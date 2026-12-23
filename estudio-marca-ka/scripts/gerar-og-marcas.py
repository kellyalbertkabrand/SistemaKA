# -*- coding: utf-8 -*-
"""
Gera as IMAGENS DE PRÉVIA (Open Graph) de cada estúdio de marca.

Quando a KA manda o link de um estúdio no WhatsApp, o aplicativo mostra um
cartão com uma imagem, um título em negrito e uma descrição. A imagem é a
`og:image` declarada no HTML — e, sem ela, o cartão sai só com o endereço
(foi o que a KA viu ao mandar o link do Conecta às clientes dela).

Cada marca ganha um 1200x630 com o FUNDO e o LOGOTIPO OFICIAL dela. O texto
("Estúdio de Marca · Conecta") não entra na imagem: ele é o título do cartão,
que o WhatsApp já escreve em negrito. Assim a arte não depende de fonte nem
de quebra de linha, e o logotipo é sempre o arquivo que o designer entregou.

    python3 -I scripts/gerar-og-marcas.py      (a partir de estudio-marca-ka/)

Precisa de: pillow, fonttools, brotli, cairosvg.

⚠️ O conteúdo fica dentro do QUADRADO CENTRAL (630x630) da arte: quando o
aplicativo mostra a miniatura pequena, ele corta a imagem no centro, e o que
está nas pontas some.
"""
import io
import os
from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(RAIZ, 'public')
SAIDA = os.path.join(PUB, 'og')
TMP = os.environ.get('OG_TMP', '/tmp/og-fontes')

LARG, ALT = 1200, 630
CAIXA_L, CAIXA_A = 600, 300          # espaço máximo do logotipo
CENTRO = (LARG // 2, ALT // 2)


def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def aparar(img):
    """Tira a moldura vazia: sem isso o logotipo sai pequeno dentro da arte."""
    bb = img.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    return img.crop(bb) if bb else img


def repintar(img, cor):
    """Repinta o ALFA. Só vale em arquivo de UMA cor (ver logos.ts)."""
    tinta = Image.new('RGBA', img.size, hexrgb(cor) + (255,))
    tinta.putalpha(img.getchannel('A'))
    return tinta


def abrir(rel, cor=None):
    img = aparar(Image.open(os.path.join(PUB, rel.lstrip('/'))).convert('RGBA'))
    return repintar(img, cor) if cor else img


def cabendo(img, larg, alt):
    e = min(larg / img.size[0], alt / img.size[1])
    return img.resize((max(1, round(img.size[0] * e)), max(1, round(img.size[1] * e))), Image.LANCZOS)


def ttf(rel, peso=None):
    """woff2 da marca -> ttf (o Pillow não lê woff2)."""
    from fontTools.ttLib import TTFont
    os.makedirs(TMP, exist_ok=True)
    nome = os.path.basename(rel).replace('.woff2', '') + (f'-{peso}' if peso else '') + '.ttf'
    destino = os.path.join(TMP, nome)
    if not os.path.exists(destino):
        f = TTFont(os.path.join(PUB, rel.lstrip('/')))
        if peso and 'fvar' in f:
            from fontTools.varLib.instancer import instantiateVariableFont
            f = instantiateVariableFont(f, {'wght': peso})
        f.flavor = None
        f.save(destino)
    return destino


def svg(rel, recorte, cor, alvo_l):
    """Rasteriza um pedaço de um SVG oficial (as pranchas da Shapes)."""
    import re
    import cairosvg
    texto = open(os.path.join(PUB, rel.lstrip('/')), encoding='utf-8').read()
    x, y, l, a = recorte
    folga = max(l, a) * 0.01
    vb = f'viewBox="{x - folga} {y - folga} {l + 2 * folga} {a + 2 * folga}"'
    texto = re.sub(r'viewBox="[^"]*"', vb, texto, count=1)
    texto = re.sub(r'\s(width|height)="[^"]*"', '', texto, count=2)
    png = cairosvg.svg2png(bytestring=texto.encode('utf-8'), output_width=alvo_l)
    return repintar(aparar(Image.open(io.BytesIO(png)).convert('RGBA')), cor)


def texto_img(txt, fonte, tamanho, cor, espaco=0.0):
    """Desenha texto com entreletras (o Pillow não tem letter-spacing)."""
    f = ImageFont.truetype(fonte, tamanho)
    extra = round(tamanho * espaco)
    larguras = [f.getlength(c) for c in txt]
    larg = round(sum(larguras) + extra * (len(txt) - 1)) + 4
    alt = tamanho * 2
    img = Image.new('RGBA', (larg, alt), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    x = 2.0
    for c, w in zip(txt, larguras):
        d.text((x, tamanho // 2), c, font=f, fill=hexrgb(cor) + (255,))
        x += w + extra
    return aparar(img)


def empilhar(itens, gap, alinhar='centro'):
    """Junta imagens uma sob a outra."""
    larg = max(i.size[0] for i in itens)
    alt = sum(i.size[1] for i in itens) + gap * (len(itens) - 1)
    o = Image.new('RGBA', (larg, alt), (0, 0, 0, 0))
    y = 0
    for i in itens:
        o.alpha_composite(i, (0 if alinhar == 'esquerda' else (larg - i.size[0]) // 2, y))
        y += i.size[1] + gap
    return o


def lado_a_lado(a, b, gap):
    larg = a.size[0] + gap + b.size[0]
    alt = max(a.size[1], b.size[1])
    o = Image.new('RGBA', (larg, alt), (0, 0, 0, 0))
    o.alpha_composite(a, (0, (alt - a.size[1]) // 2))
    o.alpha_composite(b, (a.size[0] + gap, (alt - b.size[1]) // 2))
    return o


# --- o lockup de cada marca -------------------------------------------------

def lockup_conecta():
    """Símbolo + (wordmark sobre a tagline) — o lockup oficial, montado como
    no ConectaLogo.tsx (que não tem arquivo único: é montado em React)."""
    H = 240
    simbolo = cabendo(abrir('/clientes/conecta/conecta-simbolo.png'), H, H)
    word = abrir('/clientes/conecta/conecta-wordmark-branco.png')
    word = cabendo(word, 10_000, round(H * 0.462))
    tag = texto_img('NÚCLEO DE NEGÓCIOS ACIGRA', ttf('/clientes/conecta/fonts/sora-var.woff2', 500),
                    round(H * 0.135), '#FFFFFF', espaco=0.14)
    tag.putalpha(tag.getchannel('A').point(lambda v: round(v * 0.92)))
    # A tagline alinha pela ESQUERDA do wordmark, como no ConectaLogo.tsx
    # (a coluna é um flex com align-items padrão).
    return lado_a_lado(simbolo, empilhar([word, tag], round(H * 0.058), 'esquerda'), round(H * 0.16))


MARCAS = {
    'conecta': dict(fundo='#1B2A4A', logo=lockup_conecta),
    # Forma e KA assinam em PRETO sobre o creme (é como o logotipo foi
    # entregue e como o ícone do atalho já sai): sem repintar.
    'forma': dict(fundo='#EFEBDE', logo=lambda: abrir('/clientes/forma/forma-horizontal-preto.png')),
    'ka': dict(fundo='#E7E0CD', logo=lambda: abrir('/logo-ka.png')),
    # O dourado do Martini é metálico (degradê): entra como o designer entregou.
    'martini': dict(fundo='#37433B', logo=lambda: abrir('/clientes/martini/martini-horizontal.png')),
    # A Shapes só tem o vetor, e o arquivo é uma PRANCHA com 3 lockups.
    'shapes': dict(fundo='#FF7829', logo=lambda: svg('/clientes/shapes/elementos/logo-lockup-horizontal.svg',
                                                     (193.7, 330.4, 744.3, 197.8), '#FFFFFF', 1400)),
    # A Grazi não tem arquivo de logotipo: a assinatura dela nos cards é o @.
    'grazi': dict(fundo='#AF7632', logo=lambda: texto_img(
        '@sougrazimartini', ttf('/clientes/grazi/fonts/poppins-600.woff2'), 120, '#F3EEE8', espaco=0.01)),
}


def gerar(slug, cfg):
    arte = Image.new('RGB', (LARG, ALT), hexrgb(cfg['fundo']))
    logo = cabendo(cfg['logo'](), CAIXA_L, CAIXA_A)
    arte.paste(logo, (CENTRO[0] - logo.size[0] // 2, CENTRO[1] - logo.size[1] // 2), logo)
    destino = os.path.join(SAIDA, f'estudio-{slug}.png')
    arte.save(destino, optimize=True)
    kb = os.path.getsize(destino) / 1024
    print(f'  og/estudio-{slug}.png  logo {logo.size[0]}x{logo.size[1]}  {kb:.0f} KB')
    return kb


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    for slug, cfg in MARCAS.items():
        gerar(slug, cfg)
