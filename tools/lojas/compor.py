import os
TRAB=os.environ.get('TRAB','/tmp/lj')  # pasta de trabalho: fontes .ttf e as telas cruas (cel3/, ipad/)
SAIDA=os.environ.get('SAIDA','lojas/imagens')
from PIL import Image, ImageDraw, ImageFont
import os
TINTA=(21,20,15); PAPEL=(244,242,236); LIMA=(215,255,60); CINZA=(168,164,152)
B=TRAB+'/brico.ttf'; I=TRAB+'/inst.ttf'
# ordem da loja: (arquivo, texto, parte marcada)
TELAS=[('2-conversa','Diga o que quer.','O Nivo monta o plano.'),
 ('1-hoje','Do objetivo grande','ao passo de hoje.'),
 ('3-plano','A vida apertou?','O Nivo refaz o plano.'),
 ('4b-area','Estudo, saúde, leitura.','Cada coisa no lugar.'),
 ('5-habito','Falhou um dia?','Nada zera.'),
 ('6-voce','Veja o quanto','você já andou.'),
 ('7-manual','Prefere do seu jeito?','Monte você mesmo.')]

def tela(img, w, raio, corte_altura=None):
    im=img.convert('RGB')
    h=int(im.height*w/im.width); im=im.resize((w,h),Image.LANCZOS)
    if corte_altura and corte_altura<h: im=im.crop((0,0,w,corte_altura)); h=corte_altura
    m=Image.new('L',(w,h),0); ImageDraw.Draw(m).rounded_rectangle((0,0,w-1,h-1+ (raio if corte_altura else 0)),radius=raio,fill=255)
    return im,m

def fonte_var(tam):
    f=ImageFont.truetype(B,tam)
    try: f.set_variation_by_name('Bold')
    except Exception: pass
    return f

def gerar(tipo, pasta, W, H, larg_tela, tam, margem, y_leg, y_tela, raio, corte=False):
    os.makedirs(f'{SAIDA}/{tipo}',exist_ok=True)
    for k,(arq,t1,t2) in enumerate(TELAS,1):
        c=Image.new('RGB',(W,H),TINTA); d=ImageDraw.Draw(c)
        t=tam
        while max(d.textlength(t1,font=fonte_var(t)),d.textlength(t2,font=fonte_var(t)))>W-2*margem: t-=2
        fim=legenda2(d,margem,y_leg,W-2*margem,t1,t2,t)
        raw=Image.open(f'{TRAB}/{pasta}/{arq}.png')
        lt=larg_tela
        if not corte: lt=min(larg_tela,int((H-60-y_tela)*raw.width/raw.height))
        x=(W-lt)//2
        im,m=tela(raw,lt,raio,(H-y_tela) if corte else None)
        c.paste(im,(x,y_tela),m)
        c.save(f'{SAIDA}/{tipo}/{k:02d}-{arq.split("-",1)[1]}.png')

def legenda2(d,x,y,largura,t1,t2,tam):
    f=fonte_var(tam); linhas=[]
    for parte,cor in ((t1,PAPEL),(t2,LIMA)):
        atual=''
        for p in parte.split():
            teste=(atual+' '+p).strip()
            if d.textlength(teste,font=f)>largura and atual: linhas.append((atual,cor)); atual=p
            else: atual=teste
        linhas.append((atual,cor))
    for txt,cor in linhas:
        d.text((x,y),txt,font=f,fill=cor); y+=int(tam*1.1)
    return y

# App Store iPhone 6,9" (1320 x 2868)
gerar('iphone-6.9','cel3',1320,2868,1100,104,100,150,500,64)
# App Store iPad 13" (2064 x 2752)
gerar('ipad-13','ipad',2064,2752,1800,112,132,100,400,40,corte=True)
# Google Play celular (1080 x 1920, 9:16; legenda abaixo de 20% da altura)
gerar('play-celular','cel3',1080,1920,860,64,110,80,330,48,corte=True)
print('ok')
