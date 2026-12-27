const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
await p.clock.setFixedTime(new Date('2026-12-07T10:00:00-03:00'));
const show=async(n,w=1500)=>{await p.waitForTimeout(w);await p.screenshot({path:n+'.png'});console.log('=== '+n+' '+p.url()+'\n'+(await p.innerText('body')).slice(0,500));};
await p.goto('http://localhost:8123/');await p.waitForTimeout(3000);
await p.getByText('Passar numa prova ou concurso',{exact:true}).click();await p.waitForTimeout(300);
await p.getByText('Continuar',{exact:true}).click();await p.waitForTimeout(800);
await p.getByText('1 hora',{exact:true}).click();await p.getByText('À noite',{exact:true}).click();
await p.getByText('Montar o meu plano com o Nivo',{exact:true}).click();await p.waitForTimeout(6000);
await p.getByText('Começar este plano',{exact:true}).click();await p.waitForTimeout(2500);
for (const t of ['Quero voltar a correr','Quero ler mais livros','Quero dormir melhor']) {
  await p.goto('http://localhost:8123/conversa');await p.waitForTimeout(2500);
  const c=p.getByPlaceholder('Escreva ou fale com o Nivo');await c.fill(t);await c.press('Enter');await p.waitForTimeout(6000);
  await show('m-'+t.split(' ').pop());
  await p.getByText('Começar este plano',{exact:true}).click();await p.waitForTimeout(2500);
}
await p.goto('http://localhost:8123/areas');await show('m-areas');
await ctx.storageState({path:'base.json'});await b.close()})();
