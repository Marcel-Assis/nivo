/* As imagens das lojas em estilo conversa (Marcel, 27/12/2026: "bem marketing, como uma conversa normal").
   Cada cena de cenas.json vira uma imagem nos tamanhos das lojas, em lojas/imagens/<pasta>/NN-<nome>.png. Rode da raiz: node tools/lojas/cenas.js
   Fontes em TRAB (padrão /tmp/lj): brico.ttf (Bricolage Grotesque 700) e inst500.ttf (Instrument Sans 500). */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const TRAB = process.env.TRAB || '/tmp/lj';
const CENAS = JSON.parse(fs.readFileSync(path.join(__dirname, 'cenas.json'), 'utf8'));
/* a tela de verdade do app que aparece embaixo, ou ao lado no iPad (Apple 2.3.3: mostrar o app em uso): as fotos cruas de foto.js em TRAB/cel3,
   e no iPad só a coluna do conteúdo (TRAB/ipad-col: TRAB/ipad recortado de x 640 a 1920) */
const TAMANHOS = [
  ['iphone-6.9', 440, 956, 3, { cru: 'cel3', pt: 16, fh: 7.2, mt: 9, gap: 2.6, fb: 4, pb: 2.9, rb: 5.2, fa: 7.4, fq: 3.2 }],
  ['ipad-13', 1032, 1376, 2, { cru: 'ipad-col', lado: 1, pt: 8, fh: 6, mt: 6, gap: 1.9, fb: 3, pb: 2, rb: 3.4, fa: 5, fq: 2.3 }],
  ['play-celular', 360, 640, 3, { cru: 'cel3', pt: 8, fh: 7, mt: 5, gap: 1.8, fb: 3.5, pb: 2.4, rb: 4.6, fa: 6.4, fq: 2.8 }],
];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const AV = '<div class="av"><svg viewBox="0 0 100 100"><path fill="#D7FF3C" d="M14 66h72v20H14zM36 48h50v18H36zM58 36h28v12H58zM64 12h16v16H64z" transform="translate(13 13) scale(.74)"/></svg></div>';
const CHECK = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#15140F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function el([tipo, a, b]) {
  if (tipo === 'eu') return `<div class="m eu">${esc(a)}</div>`;
  if (tipo === 'ia') return `<div class="l">${AV}<div class="m ia">${esc(a)}</div></div>`;
  if (tipo === 'q') return `<div class="q">${esc(a)}</div>`;
  if (tipo === 'botao') return `<div class="bt">${esc(a)}</div>`;
  if (tipo === 'lista') return `<div class="cx"><div class="ct">${esc(a)}</div>${b.map(([t, f]) => `<div class="li${f ? ' f' : ''}"><span>${esc(t)}</span><i>${f ? CHECK : ''}</i></div>`).join('')}</div>`;
  if (tipo === 'areas') return `<div class="cx">${a.map(([n, c, d]) => `<div class="ar"><b><em style="background:${c}"></em>${esc(n)}</b><small>${esc(d)}</small></div>`).join('')}</div>`;
  if (tipo === 'chips') return `<div class="chips">${a.map(t => `<span>${esc(t)}</span>`).join('')}</div>`;
  if (tipo === 'hoje') {
    const L = (n, d, f, extra) => `<div class="hl${f ? ' f' : ''}"><div><b>${esc(n)}</b><small>${esc(d)}</small></div>${extra ? `<span class="mais">${esc(extra)}</span>` : ''}<i>${f ? CHECK : ''}</i></div>`;
    const G = (n, c) => `<div class="hg"><em style="background:${c}"></em>${esc(n)}</div>`;
    return `<div class="hero"><small class="dt">Segunda, 28 de dezembro</small><div class="ht">Hoje</div><div class="hf">3 de 6 feitos. Faltam <span class="mk">3 passos</span>.</div>
      ${G('Estudo', '#4E8FD8')}${L('Bloco de estudo', '50 de 100 min', false, '+50 min')}
      ${G('Saúde', '#E8834F')}${L('Beber água', '1,5 L de 2 L', false, '+250 ml')}${L('Treino de corrida', '30 min de 30 min', true)}${L('Sol pela manhã', '10 min', true)}
      ${G('Leitura', '#3FAE7A')}${L('Ler', '20 páginas', false, '+5 páginas')}${L('Escolher o livro de janeiro', 'tarefa de hoje', true)}</div>`;
  }
  if (tipo === 'areashero') {
    const A = (n, c, p, itens) => `<div class="ah"><div class="an"><em style="background:${c}"></em><b>${esc(n)}</b></div><small>${esc(p)}</small><div class="ai">${itens.map(t => `<span>${esc(t)}</span>`).join('')}</div></div>`;
    return `<div class="hero">${A('Estudo', '#4E8FD8', 'Concurso em junho · semana 4 de 6', ['Bloco de estudo', 'Simulado dia 3', 'Lista: material'])}
      ${A('Saúde', '#E8834F', 'Correr 5 km · 3 treinos por semana', ['Treino', 'Beber água', 'Dentista quinta'])}
      ${A('Leitura', '#3FAE7A', '12 livros no ano · 20 páginas por dia', ['Ler', 'Livros para ler'])}
      ${A('Trabalho', '#9B7FE0', 'Falar melhor em reuniões', ['Preparar a pauta', 'Anotações'])}</div>`;
  }
  if (tipo === 'progresso') {
    let s = '';
    for (let i = 0; i < 28; i++) s += `<em class="${[3, 9, 10, 16, 23, 27].includes(i) ? '' : 'on'}"></em>`;
    const B = (n, d, p, c) => `<div class="pb"><div class="pn"><b><em style="background:${c}"></em>${esc(n)}</b><small>${esc(d)}</small></div><div class="bar"><div style="width:${p}%"></div></div></div>`;
    return `<div class="hero"><div class="big"><span class="mk">22 dias</span> com algum passo nas últimas 4 semanas.</div><div class="pg pg7">${s}</div>
      ${B('Estudar para a prova', 'etapa 2 de 3', 62, '#4E8FD8')}${B('Voltar a correr', '11 de 17 treinos', 65, '#E8834F')}${B('Ler todo dia', '18 de 21 dias', 86, '#3FAE7A')}</div>`;
  }
  if (tipo === 'pontos') {
    let s = '';
    for (let i = 0; i < 30; i++) s += `<em class="${[3, 9, 10, 16, 21, 22, 27, 29].includes(i) ? '' : 'on'}"></em>`;
    return `<div class="cx"><div class="pg">${s}</div><div class="ct" style="margin:0">22 dias com algum passo</div></div>`;
  }
  return '';
}
const CSS = fs.readFileSync(path.join(__dirname, 'conversa.html'), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1] + `
.cx{background:var(--papel);border-radius:calc(var(--u)*var(--rb));padding:calc(var(--u)*var(--pb)*1.3);margin-left:calc(var(--u)*(var(--fa) + 2.2))}
.ct{font-size:calc(var(--u)*var(--fq));color:#6f6b60;margin-bottom:calc(var(--u)*1.4)}
.li{display:flex;align-items:center;justify-content:space-between;font-size:calc(var(--u)*var(--fb));color:var(--tinta);padding:calc(var(--u)*1.2) 0}
.li.f span{text-decoration:line-through;color:#8f8b80}
.li i{flex:none;width:calc(var(--u)*var(--fa)*.8);height:calc(var(--u)*var(--fa)*.8);border-radius:50%;border:2px solid #8f8b80;display:flex}
.li.f i{background:var(--lima);border-color:var(--lima)}.li i svg{width:70%;margin:auto}
.ar{padding:calc(var(--u)*1.3) 0}.ar b{display:flex;align-items:center;gap:calc(var(--u)*1.6);font-family:Brico;font-size:calc(var(--u)*var(--fb)*1.15);color:var(--tinta)}
.ar em{width:calc(var(--u)*1.8);height:calc(var(--u)*1.8);border-radius:50%}
.ar small{display:block;color:#6f6b60;font-size:calc(var(--u)*var(--fq));margin-top:calc(var(--u)*.5);padding-left:calc(var(--u)*3.4)}
.pg{display:grid;grid-template-columns:repeat(10,1fr);gap:calc(var(--u)*1.6);margin-bottom:calc(var(--u)*2)}
.pg em{aspect-ratio:1;border-radius:50%;background:#dcd8cd}.pg em.on{background:var(--tinta)}
.tela{flex:1;min-height:0;width:88%;margin:calc(var(--u)*7) auto 0;object-fit:cover;border-radius:calc(var(--u)*5) calc(var(--u)*5) 0 0;display:block}
body.lado{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr;column-gap:calc(var(--u)*5)}
body.lado h1{grid-column:1/3}body.lado .c{grid-column:1;align-self:start}
body.lado .tela{grid-column:2;grid-row:2;width:100%;height:auto;max-height:100%;object-fit:contain;align-self:start;margin:calc(var(--u)*var(--mt)) 0 0;border-radius:calc(var(--u)*3)}
.hero{background:var(--papel);border-radius:calc(var(--u)*var(--rb)*1.2);padding:calc(var(--u)*var(--pb)*2) calc(var(--u)*var(--pb)*1.8);color:var(--tinta)}
.dt{color:#6f6b60;font-size:calc(var(--u)*var(--fq))}.ht{font-family:Brico;font-size:calc(var(--u)*var(--fh)*1.05);line-height:1.1}
.hf{font-family:Brico;font-size:calc(var(--u)*var(--fb)*1.15);margin:calc(var(--u)*1.2) 0 calc(var(--u)*2.4)}
.mk{background:linear-gradient(transparent 58%,var(--lima) 58%,var(--lima) 92%,transparent 92%)}
.hg{display:flex;align-items:center;gap:calc(var(--u)*1.4);color:#6f6b60;font-size:calc(var(--u)*var(--fq));margin-top:calc(var(--u)*2.2)}
.hg em{width:calc(var(--u)*1.6);height:calc(var(--u)*1.6);border-radius:50%}
.hl{display:flex;align-items:center;gap:calc(var(--u)*2);padding:calc(var(--u)*1.3) 0}.hl>div{flex:1}
.hl b{display:block;font-family:Brico;font-weight:700;font-size:calc(var(--u)*var(--fb))}.hl small{color:#6f6b60;font-size:calc(var(--u)*var(--fq))}
.hl.f b{text-decoration:line-through;color:#8f8b80}
.hl .mais{font-family:Brico;font-size:calc(var(--u)*var(--fq)*1.1);background:var(--lima);border-radius:999px;padding:calc(var(--u)*.8) calc(var(--u)*2)}
.hl i{flex:none;width:calc(var(--u)*var(--fa));height:calc(var(--u)*var(--fa));border-radius:50%;border:2px solid #8f8b80;display:flex}
.hl.f i{background:var(--tinta);border-color:var(--tinta)}.hl i svg{width:60%;margin:auto}.hl.f i path{stroke:var(--lima)}
.chips{display:flex;flex-wrap:wrap;gap:calc(var(--u)*1.6);justify-content:center}
.chips span{color:var(--lima);border:2px solid var(--lima);border-radius:999px;padding:calc(var(--u)*1) calc(var(--u)*2.6);font-size:calc(var(--u)*var(--fq)*1.1)}
.big{font-family:Brico;font-size:calc(var(--u)*var(--fb)*1.5);line-height:1.2;margin-bottom:calc(var(--u)*3)}
.pg7{grid-template-columns:repeat(7,1fr)!important;margin-bottom:calc(var(--u)*3)}
.pb{padding:calc(var(--u)*1.4) 0}.pn{display:flex;justify-content:space-between;align-items:baseline;gap:calc(var(--u)*2)}
.pn b{display:flex;align-items:center;gap:calc(var(--u)*1.4);font-family:Brico;font-size:calc(var(--u)*var(--fb))}.pn b em{width:calc(var(--u)*1.6);height:calc(var(--u)*1.6);border-radius:50%}
.pn small{color:#6f6b60;font-size:calc(var(--u)*var(--fq))}
.bar{height:calc(var(--u)*1.6);background:#dcd8cd;border-radius:999px;margin-top:calc(var(--u)*1.2);overflow:hidden}.bar div{height:100%;background:var(--tinta);border-radius:999px}
.ah{padding:calc(var(--u)*1.8) 0}.ah+.ah{border-top:1px solid #e2ded3}
.an{display:flex;align-items:center;gap:calc(var(--u)*1.6)}.an em{width:calc(var(--u)*2);height:calc(var(--u)*2);border-radius:50%}
.an b{font-family:Brico;font-size:calc(var(--u)*var(--fb)*1.25)}.ah small{display:block;color:#6f6b60;font-size:calc(var(--u)*var(--fq));margin:calc(var(--u)*.6) 0 calc(var(--u)*1.2)}
.ai{display:flex;flex-wrap:wrap;gap:calc(var(--u)*1.2)}.ai span{background:#e7e3d8;border-radius:999px;padding:calc(var(--u)*.7) calc(var(--u)*1.8);font-size:calc(var(--u)*var(--fq))}
body{background:radial-gradient(120% 60% at 100% 0%,#2a2a1a 0%,var(--tinta) 55%)}
body::after{content:'';position:fixed;right:calc(var(--u)*-6);bottom:calc(var(--u)*-6);width:calc(var(--u)*46);height:calc(var(--u)*46);opacity:.06;z-index:-1;
 background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cpath fill='%23D7FF3C' d='M14 66h72v20H14zM36 48h50v18H36zM58 36h28v12H58zM64 12h16v16H64z'/%3E%3C/svg%3E") no-repeat center/contain}
body.ipad .hero{zoom:.78}body.ipad .chips{zoom:.85}
.bt{align-self:flex-end;background:var(--lima);color:var(--tinta);font-family:Brico;font-size:calc(var(--u)*var(--fb));padding:calc(var(--u)*var(--pb)*1.1) calc(var(--u)*var(--pb)*2.4);border-radius:999px}`;
(async () => {
  for (const f of ['brico.ttf', 'inst500.ttf']) if (!fs.existsSync(path.join(TRAB, f))) throw new Error('falta ' + f + ' em ' + TRAB);
  const b = await chromium.launch();
  for (const [k, c] of CENAS.entries()) {
    const html = path.join(TRAB, `cena-${c.n}.html`);
    fs.writeFileSync(html, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><style>${CSS}</style></head><body><h1>${esc(c.t1)}<b>${esc(c.t2)}</b></h1><div class="c">${c.el.map(el).join('')}</div></body></html>`);
    for (const [pasta, w, h, dpr, v] of TAMANHOS) {
      if ((c.fora || []).includes(pasta)) continue;
      const num = CENAS.slice(0, k + 1).filter(x => !(x.fora || []).includes(pasta)).length;
      const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
      await p.goto('file://' + html);
      const { cru, lado, ...vars } = v;
      if (lado && c.tela) await p.evaluate(() => document.body.classList.add('lado'));
      if (lado) await p.evaluate(() => document.body.classList.add('ipad'));
      await p.addStyleTag({ content: `:root{--w:${w}px;--wpx:${w}px;--hpx:${h}px;${Object.entries(vars).map(([x, y]) => `--${x}:${y}`).join(';')}}` });
      if (c.tela) await p.evaluate(([src, pos]) => { const i = document.createElement('img'); i.src = src; i.className = 'tela'; i.style.objectPosition = pos; document.body.appendChild(i); return new Promise(r => (i.onload = r)); }, ['file://' + path.join(TRAB, cru, c.tela + '.png'), (lado ? 'left top' : 'center ' + (c.pos || 'top'))]);
      await p.evaluate(() => document.fonts.ready);
      const fora = await p.evaluate(() => { const c = document.querySelector('.c'), t = document.querySelector('.tela'); if (t && t.getBoundingClientRect().height < innerHeight * 0.25) return true; return c.getBoundingClientRect().bottom > innerHeight - 8; });
      if (fora) console.log('PASSA DO FIM:', pasta, c.n);
      fs.mkdirSync(`lojas/imagens/${pasta}`, { recursive: true });
      await p.screenshot({ path: `lojas/imagens/${pasta}/${String(num).padStart(2, '0')}-${c.n}.png` });
      await p.close();
    }
  }
  await b.close();
  console.log('ok');
})();
