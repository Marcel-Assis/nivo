"""Confere os limites de caracteres dos textos das lojas (lojas/textos.md). Rode: python3 tools/lojas/contar.py"""
import re
t = open('lojas/textos.md', encoding='utf-8').read()
def campo(rotulo):
    m = re.search(r'\*\*' + re.escape(rotulo) + r'\*\*[^\n]*?:\s*`([^`]+)`', t) or re.search(r'\*\*' + re.escape(rotulo) + r'\*\*[^\n]*\n`?([^\n`]+)`?', t)
    return m.group(1).strip() if m else None
desc = re.search(r'## Descrição \(as duas lojas\)\n\n```\n(.*?)```', t, re.S).group(1).strip()
promo = re.search(r'\*\*Texto promocional\*\*[^\n]*\n(.+)', t).group(1).strip()
novid = re.search(r'\*\*Novidades desta versão\*\*[^\n]*\n(.+)', t).group(1).strip()
notas = re.search(r'\*\*Notas da versão\*\*[^\n]*\n(.+)', t).group(1).strip()
linhas = [
    ('Nome (App Store e Play)', campo('Nome'), 30, len),
    ('Subtítulo (App Store)', campo('Subtítulo'), 30, len),
    ('Palavras-chave (App Store, bytes)', campo('Palavras-chave'), 100, lambda s: len(s.encode('utf-8'))),
    ('Texto promocional (App Store)', promo, 170, len),
    ('Novidades (App Store)', novid, 4000, len),
    ('Descrição curta (Play)', campo('Descrição curta'), 80, len),
    ('Descrição (as duas)', desc, 4000, len),
    ('Notas da versão (Play)', notas, 500, len),
]
for alt in re.findall(r'^\d\. (.+)$', t.split('Texto alternativo')[1].split('##')[0], re.M):
    linhas.append(('Texto alternativo (Play)', alt, 140, len))
ok = True
for nome, s, lim, medir in linhas:
    n = medir(s or '')
    ok &= bool(s) and n <= lim
    print(f"{'ok ' if s and n <= lim else 'ERRO'} {nome}: {n}/{lim}")
raise SystemExit(0 if ok else 1)
