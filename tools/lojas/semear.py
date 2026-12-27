import json, datetime, random
random.seed(7)
s=json.load(open('base.json'))
ls=s['origins'][0]['localStorage']
it={i['name']:i for i in ls}
d=json.loads(it['nivo-dados-v1']['value'])
d['conversa']=[]
ini=datetime.date(2026,12,7); fim=datetime.date(2026,12,27)
for p in d['planos']:
  if p['status']!='ativo': continue
  for h in p['habitos']:
    day=ini
    while day<=fim:
      wd=(day.weekday()+1)%7
      if wd in h['dias'] and random.random()<0.8:
        k=f"h:{day.isoformat()}:{p['id']}:{h['id']}"
        t=int(datetime.datetime(day.year,day.month,day.day,21).timestamp()*1000)
        d['feitos'][k]=t
        if h.get('medida'): d['registros'][k]=h['medida']['alvo']
      day+=datetime.timedelta(days=1)
  # tarefas do começo já feitas
  for t in p['tarefas']:
    if t['dia']<=14 and random.random()<0.9: d['feitos'][f"t:{p['id']}:{t['id']}"]=1797000000000
# hoje (28/12): um pouco já feito
for p in d['planos']:
  for h in p['habitos']:
    k=f"h:2026-12-28:{p['id']}:{h['id']}"
    if h['nome'] in ('Sol pela manhã',): d['feitos'][k]=1798450000000
    if h['nome']=='Beber água': d['registros'][k]=750
it['nivo-dados-v1']['value']=json.dumps(d)
# avisos e instalar fora
ls.append({'name':'nivo-instalar-escondido-ate','value':'9999999999999'})
json.dump(s,open('semeado.json','w'))
for p in d['planos']: print(p['nome'],p['status'],p.get('area'),[h['nome'] for h in p['habitos']])
print(len(d['feitos']))
