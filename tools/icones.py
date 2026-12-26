"""Gera os ícones do app (public/icons e public/favicon.png) com o símbolo do Nivo: a escada de 3 degraus e o quadradinho no alto,
em lima sobre tinta (Marcel, 26/12/2026, opção A "Escada e pingo lima"). Mesmo desenho de Simbolo em src/components/ui.tsx
(viewBox 0 0 100 100). Rode: python3 tools/icones.py"""
from PIL import Image, ImageDraw

TINTA, LIMA = (21, 20, 15), (215, 255, 60)
# os retângulos da escada (x0, y0, x1, y1) no quadro de 100: degraus de baixo para cima, e o quadradinho no alto
ESCADA = [(14, 66, 86, 86), (36, 48, 86, 66), (58, 36, 86, 48), (64, 12, 80, 28)]


def icone(lado, area=0.74, raio=0.27, cheio=False):
    """area = quanto do quadrado o desenho ocupa; cheio = sem cantos redondos (o maskable, que o sistema recorta)"""
    esc = 4
    L = lado * esc
    im = Image.new('RGBA', (L, L), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if cheio:
        d.rectangle((0, 0, L, L), fill=TINTA)
    else:
        d.rounded_rectangle((0, 0, L - 1, L - 1), radius=int(L * raio), fill=TINTA)
    q = L * area
    o = (L - q) / 2
    for x0, y0, x1, y1 in ESCADA:
        d.rectangle((o + x0 * q / 100, o + y0 * q / 100, o + x1 * q / 100, o + y1 * q / 100), fill=LIMA)
    return im.resize((lado, lado), Image.LANCZOS)


icone(180, cheio=True).save('public/icons/icon-180.png')  # o iPhone arredonda sozinho
icone(192).save('public/icons/icon-192.png')
icone(512).save('public/icons/icon-512.png')
icone(512, area=0.56, cheio=True).save('public/icons/maskable-512.png')
icone(64).save('public/favicon.png')

# app do celular (EAS, frente 01): iOS sem transparência (o sistema arredonda); Android adaptativo = só a escada, no centro seguro
import os
os.makedirs('assets', exist_ok=True)
icone(1024, cheio=True).save('assets/icone.png')
fg = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
esc = icone(1024, area=0.46, cheio=True)
mask = Image.new('L', (1024, 1024), 0)
ImageDraw.Draw(mask).rectangle((0, 0, 1024, 1024), fill=0)
px = esc.load()
for y in range(1024):
    for x in range(1024):
        if px[x, y][:3] != TINTA:
            mask.putpixel((x, y), 255)
fg.paste(esc, (0, 0), mask)
fg.save('assets/icone-android.png')
# abertura: o símbolo com cantos redondos, no centro (o fundo vem do app.json, claro e escuro)
icone(400).save('assets/abertura.png')
print('ícones gerados')
