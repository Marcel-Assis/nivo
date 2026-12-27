const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();
for (const [pasta,w,h,dpr] of [['cel3',390,844,3],['ipad',1032,1376,2]]){
const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dpr,storageState:'semeado.json',timezoneId:'America/Sao_Paulo',locale:'pt-BR'});
const p=await ctx.newPage();await p.clock.setFixedTime(new Date('2026-12-28T19:40:00-03:00'));
const esconder=async()=>{await p.evaluate(()=>{const fora=['Sem conta, o Nivo responde','No grátis cabem','Conhecer o Plus','Algo errado nesta resposta'];document.querySelectorAll('div,span').forEach(e=>{if(e.childElementCount<=2){const t=(e.textContent||'').trim();if(fora.some(f=>t.startsWith(f))&&t.length<140)e.style.display='none';}});});};
await p.goto('http://localhost:8123/conversa');await p.waitForTimeout(2500);
let c=p.getByPlaceholder('Escreva ou fale com o Nivo');await c.fill('Quero voltar a correr');await c.press('Enter');await p.waitForTimeout(6000);
await esconder();await p.waitForTimeout(300);await p.screenshot({path:pasta+'/8-decide.png'});
await p.goto('http://localhost:8123/conversa');await p.waitForTimeout(2500);
c=p.getByPlaceholder('Escreva ou fale com o Nivo');await c.fill('Quero juntar R$ 5 mil até junho');await c.press('Enter');await p.waitForTimeout(6000);
await p.getByText('Começar este plano',{exact:true}).last().click();await p.waitForTimeout(2500);
const id=await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('nivo-dados-v1'));return d.planos.find(x=>x.juntar&&x.status==='ativo').id});
await p.goto('http://localhost:8123/plano/'+id);await p.waitForTimeout(2500);await esconder();await p.waitForTimeout(300);
await p.screenshot({path:pasta+'/9-juntar.png'});await ctx.close();}
await b.close()})();
