"""Ilustrações em traço técnico do universo da MS Noble (marmoraria, porcelanato, bancadas).
Padrão KA: traço marinho 2,5; linhas finas marinho 45% 1,5; cotas e destaques em caramelo; fundos papel/papel 2.
SVG sem <text>."""

M = "#152535"; C = "#d86f2a"; P1 = "#f8f7f2"; P2 = "#eeece4"
T = f'stroke="{M}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"'
F = f'stroke="{M}" stroke-opacity="0.45" stroke-width="1.5" fill="none" stroke-linecap="round"'
K = f'stroke="{C}" stroke-width="1.5" fill="none" stroke-linecap="round"'
K2 = f'stroke="{C}" stroke-width="2.5" fill="none" stroke-linecap="round"'

def svg(w, h, corpo, label):
    return f'<svg viewBox="0 0 {w} {h}" aria-label="{label}">{corpo}</svg>'

def tick(x, y):
    return f'<line x1="{x-6}" y1="{y+6}" x2="{x+6}" y2="{y-6}" {K2}/>'

def cota_h(x1, x2, y, ext_to=None):
    s = f'<line x1="{x1}" y1="{y}" x2="{x2}" y2="{y}" {K}/>' + tick(x1, y) + tick(x2, y)
    if ext_to is not None:
        s += f'<line x1="{x1}" y1="{y-8}" x2="{x1}" y2="{ext_to}" {K} stroke-dasharray="3 5"/>'
        s += f'<line x1="{x2}" y1="{y-8}" x2="{x2}" y2="{ext_to}" {K} stroke-dasharray="3 5"/>'
    return s

def cota_v(x, y1, y2):
    return (f'<line x1="{x}" y1="{y1}" x2="{x}" y2="{y2}" {K}/>'
            f'<line x1="{x-6}" y1="{y1+6}" x2="{x+6}" y2="{y1-6}" {K2}/>'
            f'<line x1="{x-6}" y1="{y2+6}" x2="{x+6}" y2="{y2-6}" {K2}/>')

def veios(x, y, w, h, n=3, seed=0):
    """Veios de pedra: curvas finas dentro de um retângulo."""
    s = ""
    for i in range(n):
        y0 = y + h * (0.2 + 0.3 * i) + (seed % 3) * 3
        s += (f'<path d="M{x+4} {y0} C{x+w*0.3} {y0-h*0.25}, {x+w*0.55} {y0+h*0.3}, {x+w-4} {y0-h*0.1}" {F}/>')
    return s

# 1. Bancada em vista frontal com cotas
BANCADA = svg(640, 250,
    f'<line x1="30" y1="232" x2="610" y2="232" {F}/>'
    f'<rect x="100" y="120" width="440" height="112" fill="{P1}" {T}/>'
    f'<line x1="246" y1="120" x2="246" y2="232" {F}/><line x1="393" y1="120" x2="393" y2="232" {F}/>'
    f'<line x1="226" y1="140" x2="226" y2="168" {K2}/><line x1="266" y1="140" x2="266" y2="168" {K2}/><line x1="413" y1="140" x2="413" y2="168" {K2}/>'
    f'<rect x="80" y="96" width="480" height="24" fill="{P2}" {T}/>'
    + veios(80, 96, 480, 24, 1) +
    f'<path d="M330 96 V66 Q330 56 344 56 H362" fill="none" {T}/>'
    + cota_h(80, 560, 30, 88) + cota_v(596, 96, 120),
    "Bancada em vista frontal com cotas")

# 2. Corte da bancada com a camada de adesivo e detalhe ampliado
ADESIVO = svg(640, 250,
    '<defs><pattern id="hach" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
    f'<line x1="0" y1="0" x2="0" y2="10" stroke="{M}" stroke-opacity="0.45" stroke-width="1.5"/></pattern>'
    '<clipPath id="lupa"><circle cx="490" cy="125" r="96"/></clipPath></defs>'
    f'<rect x="40" y="96" width="300" height="24" fill="{P2}" {T}/>'
    f'<rect x="40" y="120" width="300" height="7" fill="{C}"/>'
    f'<rect x="40" y="127" width="300" height="46" fill="url(#hach)" {T}/>'
    f'<circle cx="300" cy="122" r="26" {K2}/>'
    f'<line x1="324" y1="112" x2="396" y2="94" {K}/>'
    '<g clip-path="url(#lupa)">'
    f'<rect x="380" y="20" width="230" height="86" fill="{P2}"/>'
    + veios(380, 30, 230, 60, 2) +
    f'<rect x="380" y="106" width="230" height="24" fill="{C}"/>'
    f'<rect x="380" y="130" width="230" height="110" fill="url(#hach)"/>'
    f'<line x1="380" y1="106" x2="610" y2="106" {T}/><line x1="380" y1="130" x2="610" y2="130" {T}/>'
    '</g>'
    f'<circle cx="490" cy="125" r="96" fill="none" {T}/>',
    "Corte da bancada com a camada de adesivo ampliada em detalhe")

# 3. Degraus em porcelanato com cotas iguais
DEGRAUS = svg(640, 250,
    f'<line x1="30" y1="232" x2="610" y2="232" {F}/>'
    f'<path d="M80 232 V196 H190 V160 H300 V124 H410 V88 H520 V232" fill="{P1}" {T}/>'
    f'<rect x="80" y="190" width="116" height="8" fill="{P2}" {T}/>'
    f'<rect x="190" y="154" width="116" height="8" fill="{P2}" {T}/>'
    f'<rect x="300" y="118" width="116" height="8" fill="{P2}" {T}/>'
    f'<rect x="410" y="82" width="116" height="8" fill="{P2}" {T}/>'
    + cota_h(80, 190, 40) + cota_h(190, 300, 40) + cota_h(300, 410, 40) + cota_h(410, 520, 40)
    + f'<line x1="566" y1="232" x2="566" y2="88" {K}/>'
    + "".join(f'<line x1="560" y1="{y+6}" x2="572" y2="{y-6}" {K2}/>' for y in (232, 196, 160, 124, 88)),
    "Degraus em porcelanato com cotas iguais")

# 4. Nível de bolha sobre a superfície
NIVEL = svg(640, 200,
    f'<line x1="40" y1="142" x2="600" y2="142" {F}/>'
    f'<rect x="90" y="86" width="460" height="56" rx="10" fill="{P2}" {T}/>'
    f'<rect x="270" y="98" width="100" height="32" rx="16" fill="{P1}" {T}/>'
    f'<line x1="304" y1="98" x2="304" y2="130" {F}/><line x1="336" y1="98" x2="336" y2="130" {F}/>'
    f'<ellipse cx="320" cy="114" rx="12" ry="9" fill="{C}"/>'
    f'<rect x="130" y="100" width="18" height="28" rx="9" fill="{P1}" {T}/>'
    f'<rect x="492" y="100" width="18" height="28" rx="9" fill="{P1}" {T}/>'
    + cota_h(90, 550, 50),
    "Nível de bolha apoiado sobre uma superfície")

# 5. Esquadro conferindo o canto da peça
ESQUADRO = svg(640, 250,
    f'<rect x="90" y="130" width="400" height="60" fill="{P2}" {T}/>'
    + veios(90, 130, 400, 60, 2) +
    f'<path d="M360 70 H540 V230 H514 V96 H360 Z" fill="{P1}" {T}/>'
    f'<path d="M490 150 H470 V130" {K2}/>'
    + "".join(f'<line x1="{x}" y1="70" x2="{x}" y2="80" {F}/>' for x in range(380, 520, 20))
    + cota_h(90, 490, 228) + cota_v(60, 130, 190),
    "Esquadro conferindo o canto de uma peça de pedra")

# 6. Bloco bruto e placa polida com o mesmo veio
BLOCO = svg(640, 250,
    f'<path d="M60 200 L80 92 L150 62 L250 78 L280 150 L246 214 L120 222 Z" fill="{P2}" {T}/>'
    f'<path d="M84 160 C130 120, 170 170, 262 110" {F}/><path d="M100 200 C150 170, 200 200, 250 170" {F}/>'
    f'<path d="M300 140 H360" {K2}/><path d="M348 128 L362 140 L348 152" {K2}/>'
    f'<rect x="390" y="62" width="190" height="160" rx="4" fill="{P1}" {T}/>'
    f'<path d="M394 160 C430 120, 480 170, 576 110" {F}/><path d="M394 200 C450 170, 510 200, 576 170" {F}/>'
    f'<path d="M420 120 C460 100, 520 140, 560 90" stroke="{C}" stroke-width="2" fill="none"/>',
    "Bloco de pedra bruto que vira placa polida, revelando o veio")

# 7. Amostras de pedra em leque
def _amostra(ang, fill):
    return (f'<g transform="rotate({ang} 320 220)"><rect x="285" y="40" width="70" height="170" rx="8" fill="{fill}" {T}/>'
            f'<path d="M290 90 C310 80, 330 120, 350 100" {F}/><path d="M290 150 C315 135, 330 170, 350 150" {F}/></g>')
LEQUE = svg(640, 250,
    _amostra(-36, P1) + _amostra(-12, P2) + _amostra(12, P1) + _amostra(36, P2)
    + f'<circle cx="320" cy="200" r="9" fill="{C}"/>',
    "Amostras de pedra abertas em leque")

# 8. Placas espelhadas (book-match)
ESPELHO = svg(640, 250,
    f'<rect x="130" y="30" width="190" height="200" fill="{P2}" {T}/>'
    f'<rect x="320" y="30" width="190" height="200" fill="{P2}" {T}/>'
    f'<path d="M320 60 C260 80, 230 140, 140 120" {F}/><path d="M320 60 C380 80, 410 140, 500 120" {F}/>'
    f'<path d="M320 150 C270 160, 240 210, 150 200" {F}/><path d="M320 150 C370 160, 400 210, 490 200" {F}/>'
    f'<path d="M320 100 C280 110, 250 160, 180 170" stroke="{C}" stroke-width="2" fill="none"/>'
    f'<path d="M320 100 C360 110, 390 160, 460 170" stroke="{C}" stroke-width="2" fill="none"/>'
    f'<line x1="320" y1="14" x2="320" y2="246" {K} stroke-dasharray="6 6"/>',
    "Duas placas de pedra espelhadas formando um desenho único")

# 9. A primeira bancada sobre baldes
def _balde(x):
    return (f'<path d="M{x} 150 L{x+12} 230 H{x+78} L{x+90} 150 Z" fill="{P1}" {T}/>'
            f'<path d="M{x+6} 150 Q{x+45} 110 {x+84} 150" fill="none" {F}/>'
            f'<line x1="{x+8}" y1="168" x2="{x+82}" y2="168" {F}/>')
BALDES = svg(640, 250,
    f'<line x1="30" y1="232" x2="610" y2="232" {F}/>'
    + _balde(130) + _balde(420) +
    f'<rect x="100" y="126" width="440" height="24" fill="{P2}" {T}/>'
    + veios(100, 126, 440, 24, 1) +
    cota_h(100, 540, 60, 118),
    "A primeira bancada apoiada sobre dois baldes")

# 10. Peças em série, todas iguais
SERIE = svg(640, 250,
    "".join(f'<rect x="{x}" y="{y}" width="300" height="34" fill="{P2}" {T}/>' + veios(x, y, 300, 34, 1)
            for x, y in ((90, 60), (150, 110), (210, 160)))
    + cota_h(90, 390, 30) + cota_h(210, 510, 226),
    "Três peças iguais produzidas em série")

# 11. Cozinha em elevação: bancada, armários e pendente
COZINHA = svg(640, 250,
    f'<line x1="20" y1="236" x2="620" y2="236" {F}/>'
    f'<rect x="80" y="30" width="200" height="70" fill="{P1}" {T}/>'
    f'<line x1="180" y1="30" x2="180" y2="100" {F}/>'
    f'<rect x="80" y="130" width="480" height="34" fill="{P2}" stroke="none"/>'
    + veios(80, 130, 480, 34, 1) +
    f'<rect x="96" y="172" width="448" height="64" fill="{P1}" {T}/>'
    f'<line x1="245" y1="172" x2="245" y2="236" {F}/><line x1="395" y1="172" x2="395" y2="236" {F}/>'
    f'<rect x="80" y="164" width="480" height="10" fill="{P2}" {T}/>'
    f'<line x1="450" y1="0" x2="450" y2="60" {F}/><path d="M424 84 Q450 50 476 84 Z" fill="{P1}" {T}/>'
    f'<circle cx="450" cy="94" r="6" fill="{C}"/>'
    f'<path d="M340 164 V138 Q340 128 354 128 H368" fill="none" {T}/>',
    "Cozinha em elevação com bancada de pedra, armários e pendente")

# 12. Estratos da pedra com a sondagem até a origem
ESTRATOS = svg(640, 250,
    f'<rect x="60" y="40" width="520" height="190" rx="4" fill="{P1}" {T}/>'
    f'<path d="M60 84 C180 64, 300 104, 580 74" {F}/><path d="M60 126 C200 106, 340 146, 580 116" {F}/>'
    f'<path d="M60 168 C220 150, 360 186, 580 160" {F}/><path d="M60 204 C200 194, 380 218, 580 200" {F}/>'
    f'<line x1="320" y1="10" x2="320" y2="208" {K2}/>'
    f'<circle cx="320" cy="212" r="10" fill="{C}"/>'
    f'<circle cx="320" cy="212" r="22" {K}/>',
    "Corte das camadas da pedra com uma linha que desce até a origem")

# 13. Frasco de perfume e suas notas
PERFUME = svg(640, 250,
    f'<rect x="250" y="100" width="140" height="130" rx="18" fill="{P2}" {T}/>'
    f'<rect x="295" y="76" width="50" height="24" fill="{P1}" {T}/>'
    f'<rect x="285" y="44" width="70" height="32" rx="6" fill="{P1}" {T}/>'
    f'<line x1="250" y1="190" x2="390" y2="190" {F}/>'
    f'<line x1="250" y1="150" x2="390" y2="150" {F}/>'
    f'<circle cx="440" cy="70" r="9" fill="{C}"/><circle cx="476" cy="40" r="6" fill="{C}"/><circle cx="500" cy="84" r="5" fill="{C}"/>'
    f'<path d="M406 128 C430 110, 440 96, 440 80" {K}/>',
    "Frasco de perfume com as notas se desprendendo")

# 14. Pequenas ilustrações de etapa (cartões)
def mini(corpo, label):
    return svg(240, 120, corpo, label)

CROQUI = mini(
    f'<rect x="40" y="16" width="160" height="96" fill="{P1}" {T}/>'
    f'<path d="M40 40 H120 V60 H64 V112" fill="{P2}" {T}/>'
    f'<line x1="140" y1="104" x2="206" y2="30" {K2}/><path d="M206 30 L214 22" {K2}/>',
    "Croqui da planta com a bancada desenhada")
CORTE = mini(
    f'<rect x="20" y="58" width="200" height="40" fill="{P2}" {T}/>'
    f'<line x1="120" y1="40" x2="120" y2="116" {K2} stroke-dasharray="6 6"/>'
    f'<circle cx="120" cy="34" r="24" fill="{P1}" {T}/><circle cx="120" cy="34" r="5" fill="{C}"/>',
    "Placa de pedra com a linha de corte e o disco")
INSTALADA = mini(
    f'<path d="M30 112 V56 L120 12 L210 56 V112 Z" fill="{P1}" {T}/>'
    f'<rect x="70" y="72" width="100" height="10" fill="{P2}" {T}/>'
    f'<rect x="78" y="82" width="84" height="30" fill="none" {F}/>'
    f'<circle cx="120" cy="50" r="6" fill="{C}"/>',
    "Casa com a bancada instalada")
