const {chromium}=require('playwright');const fs=require('fs');
const [,, estado, saida, w, h, dpr, escuro] = process.argv;
const telas = JSON.parse(fs.readFileSync('telas.json'));
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:+w,height:+h},deviceScaleFactor:+dpr,storageState:estado,timezoneId:'America/Sao_Paulo',locale:'pt-BR',colorScheme:escuro?'dark':'light'});
const p=await ctx.newPage();await p.clock.setFixedTime(new Date('2026-12-28T19:40:00-03:00'));
const esconder=async()=>{await p.evaluate(()=>{const fora=['Sem conta, o Nivo responde','No grátis cabem','Conhecer o Plus','Algo errado nesta resposta'];
 document.querySelectorAll('div,span').forEach(e=>{if(e.children.length===0||e.childElementCount<=2){const t=(e.textContent||'').trim();if(fora.some(f=>t.startsWith(f))&&t.length<140)e.style.display='none';}});});};
for (const t of telas){ if(t.so && t.so!==saida) continue;
  await p.goto('http://localhost:8123'+t.url);await p.waitForTimeout(2500);
  if(t.digitar){const c=p.getByPlaceholder('Escreva ou fale com o Nivo');await c.fill(t.digitar);await c.press('Enter');await p.waitForTimeout(6000);}
  if(t.clicar) for(const c of t.clicar){await p.getByText(c,{exact:true}).first().click();await p.waitForTimeout(1200);}
  if(t.rolar!==undefined){await p.evaluate((y)=>{document.querySelectorAll('div').forEach(e=>{if(e.scrollHeight>e.clientHeight+20&&getComputedStyle(e).overflowY!='visible')e.scrollTop=y;});},t.rolar);await p.waitForTimeout(600);}
  await esconder();await p.waitForTimeout(300);
  await p.screenshot({path:`${saida}/${t.n}.png`});console.log('ok',t.n);
}
await b.close()})();
