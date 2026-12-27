import os
TRAB=os.environ.get('TRAB','/tmp/lj')  # pasta de trabalho: fontes .ttf e as telas cruas (cel3/, ipad/)
SAIDA=os.environ.get('SAIDA','lojas/imagens')
from PIL import Image, ImageDraw, ImageFont
TINTA=(21,20,15); PAPEL=(244,242,236); LIMA=(215,255,60)
ESCADA=[(14,66,86,86),(36,48,86,66),(58,36,86,48),(64,12,80,28)]
B=TRAB+'/brico.ttf'
def escada(d,x,y,lado,cor):
    for a,b,c,e in ESCADA: d.rectangle((x+a*lado/100,y+b*lado/100,x+c*lado/100,y+e*lado/100),fill=cor)
# arte de destaque 1024x500
S=2; W,H=1024*S,500*S
im=Image.new('RGB',(W,H),TINTA); d=ImageDraw.Draw(im)
f=ImageFont.truetype(B,150*S); ft=ImageFont.truetype(B,46*S)
# palavra nivo com o pingo do i em lima
x0=300*S; yb=110*S
escada(d,110*S,120*S,170*S,LIMA)
partes=['n','ı','vo']
x=x0
for p in partes:
    d.text((x,yb),p,font=f,fill=PAPEL)
    if p=='ı':
        w=d.textlength('ı',font=f); q=30*S
        bb=d.textbbox((x,yb),'ı',font=f)
        d.rectangle((x+w/2-q/2,bb[1]-q-14*S,x+w/2+q/2,bb[1]-14*S),fill=LIMA)
    x+=d.textlength(p,font=f)
d.text((x0+6*S,300*S),'Conte o que quer mudar.',font=ft,fill=PAPEL)
d.text((x0+6*S,358*S),'O Nivo monta o plano.',font=ft,fill=LIMA)
im.resize((1024,500),Image.LANCZOS).save(SAIDA+'/play-arte-destaque-1024x500.png')
# ícone da loja do Google Play 512 (lima, escada em tinta) e o escuro, igual ao do celular
for nome,fundo,cor in (('play-icone-lima-512.png',LIMA,TINTA),('play-icone-escuro-512.png',TINTA,LIMA)):
    L=512*4; i=Image.new('RGB',(L,L),fundo); escada(ImageDraw.Draw(i),L*0.13,L*0.13,L*0.74,cor)
    i.resize((512,512),Image.LANCZOS).save(SAIDA+'/'+nome)
