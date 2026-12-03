#!/usr/bin/env python3
"""Gera o deck Revelação de Essência · MS Noble no padrão KA."""
import json, os, datetime
from ilustracoes import *

ROOT = os.path.dirname(os.path.abspath(__file__))
# Saída: <pasta do script>/project. Troque LOGO e LOGO_CLARO pelas urls do asset copiado no deck novo.
P = os.path.join(ROOT, "project")
os.makedirs(os.path.join(P, "slides"), exist_ok=True)

LOGO = "/_blob/c2984e161d53067f3f2daafd27e629d9"        # KA marinho
LOGO_CLARO = "/_blob/46860336c69aeb4461219a719b2b911b"  # KA papel
CLIENTE = "MS NOBLE"
PROJETO = "REVELAÇÃO DE ESSÊNCIA"

CSS_EXTRA = """
/* Revelação de Essência */
.intro { font-size:30px; font-weight:300; line-height:1.45; color:#223a52; width:1704px; }
.cartao .c30, .cartao-escuro .c30 { line-height:1.45; }
.cartao-escuro .rot { color:#df8a53; }
.faixa { width:1704px; box-sizing:border-box; display:flex; gap:40px; align-items:baseline; background:#eeece4; border-radius:24px; padding:30px 44px; }
.faixa-rot { width:380px; flex:none; }
.faixa-txt { font-size:30px; font-weight:600; line-height:1.4; text-wrap:balance; }
.aspas { font-size:30px; font-weight:300; line-height:1.4; text-wrap:balance; }
.op { font-size:64px; font-weight:200; color:#d86f2a; line-height:1; width:48px; text-align:center; flex:none; }
.eq-card { flex:1; display:flex; flex-direction:column; gap:14px; background:#eeece4; padding:40px 40px; border-radius:24px; }
.eq-nome { font-size:40px; font-weight:300; line-height:1.15; }
.frase-esq { font-size:64px; font-weight:300; line-height:1.28; }
.frase-esq-apoio { font-size:36px; font-weight:300; line-height:1.4; color:#223a52; }
.v-ph { position:absolute; left:960px; top:108px; width:852px; height:812px; box-sizing:border-box; border:2px dashed #df8a53; border-radius:24px; background:#223a52; display:flex; flex-direction:column; justify-content:center; gap:20px; padding:64px; }
.v-ph .c30 { color:#eeece4; }
.mandala { position:relative; width:400px; height:400px; flex:none; }
.mandala svg { position:absolute; left:0px; top:0px; width:400px; height:400px; }
.m-num { position:absolute; width:60px; font-size:34px; font-weight:700; color:#d86f2a; line-height:1; text-align:center; }
.m-col { width:590px; display:flex; flex-direction:column; gap:36px; flex:none; }
.m-item { display:flex; flex-direction:column; gap:10px; }
.virada .v-tit { width:840px; }
"""

def rodape(escuro=False):
    logo = LOGO_CLARO if escuro else LOGO
    return (f'<div class="pilula"></div>\n'
            f'<p class="rodape">{PROJETO} <span class="barra">|</span> <b>{CLIENTE}</b></p>\n'
            f'<img class="logo-ka" src="{logo}" alt="KA Inteligência para Marcas">')

def cab(titulo):
    return f'<div class="cab"><h2 class="tit">{titulo}</h2><div class="fio"></div></div>'

def section(id_, corpo, classe="", notas=None, com_rodape=True, escuro=False):
    cls = f' class="{classe}"' if classe else ""
    s = f'<section id="{id_}"{cls} data-transition="fade">\n{corpo}\n'
    if com_rodape:
        s += rodape(escuro) + "\n"
    if notas:
        s += f"<aside>{notas}</aside>\n"
    s += "</section>\n"
    return s

def cartoes(itens, escuro_ultimo=False, gap=28):
    out = [f'<div class="cartoes" style="gap:{gap}px">']
    for i, (rot, txt) in enumerate(itens):
        escuro = escuro_ultimo and i == len(itens) - 1
        c = "cartao-escuro" if escuro else "cartao"
        out.append(f'<div class="{c}"><p class="rot">| {rot}</p><p class="c30">{txt}</p></div>')
    out.append("</div>")
    return "\n".join(out)

def faixa(rot, txt, citacao=False):
    cls = "aspas" if citacao else "faixa-txt"
    return (f'<div class="faixa"><p class="rot faixa-rot">| {rot}</p>'
            f'<p class="{cls}">{txt}</p></div>')

def miolo(*blocos, gap=32):
    return f'<div class="miolo" style="gap:{gap}px">\n' + "\n".join(blocos) + "\n</div>"

def lead(txt):
    return f'<p class="f44" style="width:1704px">{txt}</p>'

def intro(txt):
    return f'<p class="intro">{txt}</p>'

def virada(id_, num, titulo, apoio, sugestao, tam=120):
    corpo = (f'<div class="v-ph"><p class="rot-claro">| SUGESTÃO DE IMAGEM</p>'
             f'<p class="c30">{sugestao}</p></div>\n'
             f'<p class="v-num">| {num}</p>\n'
             f'<h1 class="v-tit" style="font-size:{tam}px">{titulo}</h1>\n'
             f'<p class="v-apoio">{apoio}</p>')
    return section(id_, corpo, "virada", notas=f"Sugestão de imagem: {sugestao}", escuro=True)

def essencia(id_, titulo, rot, frase, apoio):
    corpo = cab(titulo) + "\n" + (
        '<div class="miolo" style="align-items:flex-start;gap:36px">\n'
        f'<p class="rot">| {rot}</p>\n<div class="mfio"></div>\n'
        f'<p class="frase-esq" style="width:1500px">{frase}</p>\n'
        f'<p class="frase-esq-apoio" style="width:1420px">{apoio}</p>\n</div>')
    return section(id_, corpo)

MANDALA_SVG = (
    '<svg viewBox="0 0 460 460" aria-label="Mandala do Ikigai: quatro círculos que se cruzam no centro">'
    '<circle cx="158" cy="158" r="138" fill="none" stroke="#152535" stroke-width="2.5"/>'
    '<circle cx="302" cy="158" r="138" fill="none" stroke="#152535" stroke-width="2.5"/>'
    '<circle cx="158" cy="302" r="138" fill="none" stroke="#152535" stroke-width="2.5"/>'
    '<circle cx="302" cy="302" r="138" fill="none" stroke="#152535" stroke-width="2.5"/>'
    '<circle cx="230" cy="230" r="200" fill="none" stroke="#152535" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="4 8"/>'
    '<circle cx="230" cy="230" r="13" fill="#d86f2a"/>'
    '</svg>')

def mandala(id_, nome, intro_txt, itens, revela):
    # itens: [(rot, txt)] na ordem 01 (sup. esq.), 02 (sup. dir.), 03 (inf. esq.), 04 (inf. dir.)
    nums = [(48, 52), (292, 52), (48, 296), (292, 296)]
    m = ['<div class="mandala">', MANDALA_SVG]
    for i, (x, y) in enumerate(nums):
        m.append(f'<p class="m-num" style="left:{x}px;top:{y}px">0{i+1}</p>')
    m.append("</div>")
    def col(idx):
        out = ['<div class="m-col">']
        for i in idx:
            r, t = itens[i]
            out.append(f'<div class="m-item"><p class="rot">| 0{i+1} {r}</p><p class="c28">{t}</p></div>')
        out.append("</div>")
        return "\n".join(out)
    linha = ('<div style="display:flex;gap:62px;align-items:center;width:1704px">\n'
             + col([0, 2]) + "\n" + "\n".join(m) + "\n" + col([1, 3]) + "\n</div>")
    corpo = cab(f"MANDALA DO IKIGAI <span class='barra'>|</span> <b>{nome}</b>") + "\n" + miolo(
        f'<p class="c30 apoio" style="width:1704px">{intro_txt}</p>', linha, gap=48)
    return section(id_, corpo)


CSS_EXTRA += """
/* Slides de destaque: uma frase grande por slide */
section.destaque { justify-content:center; align-items:center; gap:30px; }
.d-ilus { width:620px; height:240px; flex:none; }
.d-ilus svg { width:620px; height:240px; }
.d-rot { font-size:26px; font-weight:600; letter-spacing:5px; color:#d86f2a; line-height:1.3; text-align:center; width:1400px; }
.d-frase { font-size:64px; font-weight:300; line-height:1.28; text-align:center; width:1500px; text-wrap:balance; }
.d-apoio { font-size:36px; font-weight:300; line-height:1.4; text-align:center; width:1400px; color:#223a52; text-wrap:balance; }
.d-aspa { font-size:220px; font-weight:200; color:#d86f2a; line-height:1; height:120px; text-align:center; width:300px; }
.d-cit { font-size:60px; font-weight:300; line-height:1.3; text-align:center; width:1500px; text-wrap:balance; }
.etapa-ilus { width:240px; height:120px; }
.etapa-ilus svg { width:240px; height:120px; }
.dois { position:relative; width:760px; height:440px; flex:none; }
.dois svg { position:absolute; left:0px; top:0px; width:760px; height:440px; }
.dois-rot { position:absolute; font-size:26px; font-weight:600; letter-spacing:5px; line-height:1.3; text-align:center; }
"""

def destaque(id_, ilus, rot, frase, apoio=None, notas=None):
    partes = []
    if ilus:
        partes.append(f'<div class="d-ilus">{ilus}</div>')
    partes.append('<div class="mfio"></div>')
    if rot:
        partes.append(f'<p class="d-rot">| {rot}</p>')
    partes.append(f'<p class="d-frase">{frase}</p>')
    if apoio:
        partes.append(f'<p class="d-apoio">{apoio}</p>')
    return section(id_, "\n".join(partes), "destaque", notas=notas)

def citacao(id_, quem, texto):
    corpo = (f'<p class="d-aspa">“</p>\n<p class="d-cit">{texto}</p>\n'
             f'<div class="mfio"></div>\n<p class="d-rot">| NA VOZ DE {quem}</p>')
    return section(id_, corpo, "destaque")

def bloco(id_, titulo, lead_txt, itens, intro_txt=None, escuro_ultimo=False, gap=28):
    partes = [lead(lead_txt)]
    if intro_txt:
        partes.append(intro(intro_txt))
    partes.append(cartoes(itens, escuro_ultimo=escuro_ultimo, gap=gap))
    return section(id_, cab(titulo) + "\n" + miolo(*partes, gap=40))

def B(t):  # barra caramelo no título
    return f'<span class="barra">|</span> <b>{t}</b>'

S = []
add = lambda id_, html: S.append((id_, html))

# ---------- Abertura ----------
add("cover", section("cover", (
    '<h1 style="font-size:110px;font-weight:300;line-height:1.02;letter-spacing:3px;width:1704px">REVELAÇÃO<br><b>DE ESSÊNCIA</b></h1>\n'
    '<p style="font-size:60px;font-weight:300;line-height:1.2;width:1704px;padding:40px 0px 0px"><b>Michael e Simone</b> <span class="barra">|</span> MS Noble</p>\n'
    f'<div style="display:flex;align-items:center;gap:40px;padding:88px 0px 0px"><img src="{LOGO}" alt="KA Inteligência para Marcas" style="width:340px;height:108px;object-fit:contain"><div style="width:2px;height:96px;background:#d86f2a"></div><p style="font-size:32px;font-weight:300;line-height:1.3;width:224px;white-space:nowrap">Método <b>Marca</b><br><b>com Essência©</b></p><div style="width:2px;height:96px;background:#d86f2a"></div><p style="font-size:24px;font-weight:500;line-height:1.4;width:300px;letter-spacing:6px;white-space:nowrap">DEZEMBRO/2026</p></div>'),
    "limpa", notas="Revelação de Essência de Michael e Simone, fundadores da MS Noble. Método Marca com Essência©. KA | Inteligência para Marcas.",
    com_rodape=False))

add("etapa", destaque("etapa", ESTRATOS, "REVELAÇÃO DE ESSÊNCIA · O QUE ESTA ETAPA É",
    "A investigação da <b>origem identitária da marca</b> a partir de quem a criou."))

eq = ['<div style="display:flex;align-items:center;gap:20px;width:1704px">']
for i, n in enumerate(["História", "Tensões", "Padrões", "IKIGAI Empresarial"]):
    if i:
        eq.append('<p class="op">+</p>')
    eq.append(f'<div class="eq-card"><p class="num">0{i+1}</p><p class="eq-nome">{n}</p></div>')
eq.append("</div>")
res = ('<div style="display:flex;align-items:center;gap:20px;width:1704px"><p class="op">=</p>'
       '<div class="cartao-escuro" style="align-items:center;padding:44px 48px">'
       '<p style="font-size:56px;font-weight:600;line-height:1.1;letter-spacing:3px">ESSÊNCIA DA MARCA</p></div></div>')
add("metodo", section("metodo", cab("COMO CHEGAMOS À <b>ESSÊNCIA DA MARCA?</b>") + "\n" + miolo(
    '<p class="rot" style="width:1704px">| ATRAVÉS DA</p>', "\n".join(eq), res, gap=40)))

add("perfume", destaque("perfume", PERFUME, "COMO AS NOTAS DE UM PERFUME",
    "É preciso conhecê-las <b>para trabalhar com elas</b>."))

itens_sum = [f"Essência individual {B('Michael')}", f"Essência individual {B('Simone')}",
             "<b>A sociedade</b>", "<b>A essência da MS Noble</b>"]
lin = ['<div class="linhas" style="width:1500px">']
for i, t in enumerate(itens_sum):
    lin.append(f'<div class="linha" style="padding:26px 0px;gap:40px"><p class="num" style="width:100px;font-size:48px">0{i+1}</p><p style="font-size:48px;font-weight:300;line-height:1.25;width:1300px">{t}</p></div>')
lin.append("</div>")
add("sumario", section("sumario", cab("<b>SUMÁRIO</b>") + "\n" + miolo("\n".join(lin))))

# ---------- 01 Michael ----------
add("d1", virada("d1", "01", "MICHAEL", "A trajetória, as inquietações e o sentido que orientam sua forma de trabalhar.",
    "Michael na fábrica, acompanhando de perto a produção ou o acabamento de uma bancada."))

add("m-historia", bloco("m-historia", "A HISTÓRIA <b>DE MICHAEL</b>", "O conhecimento <b>nasceu do fazer</b>.",
    [("APRENDER", "Anos de trabalho na construção civil e domínio do revestimento."),
     ("EVOLUIR", "Em Santa Catarina, aprendeu a transformar porcelanato em bancadas."),
     ("RECOMEÇAR", "Na pandemia, retornou a Primavera do Leste e retomou o trabalho apoiado na reputação construída.")],
    intro_txt="Michael cresceu acompanhando mudanças e recomeços familiares. Iniciou na construção civil como ajudante de pedreiro e se tornou azulejista."))
add("m-historia-f", destaque("m-historia-f", BANCADA, "O QUE ISSO REVELA",
    "O trabalho das mãos se tornou <b>conhecimento que abriu novas possibilidades</b>."))

add("m-tensoes", bloco("m-tensoes", "AS TENSÕES <b>DE MICHAEL</b>", "Quando o que existe não resolve, <b>ele procura outra forma</b>.",
    [("O INCÔMODO", "Um problema de acabamento também representava risco de acidente."),
     ("A RESPOSTA", "Estudou, testou e desenvolveu ajustes para uma formulação de adesivo.")],
    intro_txt="Ao perceber que o adesivo convencional podia permitir o desprendimento de partes da bancada, Michael buscou uma solução mais resistente.",
    escuro_ultimo=True))
add("m-tensoes-f", destaque("m-tensoes-f", ADESIVO, "O QUE ISSO REVELA",
    "Não aceitar um problema como <b>parte inevitável do trabalho</b>."))

add("m-padroes", bloco("m-padroes", "OS PADRÕES <b>DE MICHAEL</b>", "A entrega <b>vale mais do que a promessa</b>.",
    [("PRECISÃO", "Desenvolveu uma técnica para padronizar degraus e acabamentos em porcelanato."),
     ("CRITÉRIO", "Interrompeu temporariamente a marmoraria quando não encontrava profissionais com o acabamento desejado."),
     ("RESPONSABILIDADE", "Relata orientar o cliente mesmo quando a solução mais adequada exige indicar outra empresa.")],
    intro_txt="A mesma exigência aparece em momentos distintos de sua atuação."))
add("m-padroes-f", destaque("m-padroes-f", DEGRAUS, "O QUE ISSO REVELA",
    "Seu padrão de trabalho <b>não se encerra na produção da peça</b>."))

tab = ['<div class="tabela">']
for r, t in [("O QUE AMA", "Trabalhar, produzir e acompanhar o que acontece na fábrica."),
             ("O QUE SABE FAZER", "Produzir peças e acompanhar cada etapa do processo."),
             ("O QUE GERA VALOR", "Trabalho bem executado, atendimento e soluções adequadas."),
             ("O QUE DESEJA CONSTRUIR", "Crescer, gerar empregos e deixar um legado maior para a empresa.")]:
    tab.append(f'<div class="tab-lin" style="padding:22px 0px"><p class="rot" style="width:480px;flex:none">| {r}</p><p class="c30" style="width:1184px">{t}</p></div>')
tab.append("</div>")
add("m-ikigai", section("m-ikigai", cab(f"IKIGAI EMPRESARIAL {B('MICHAEL')}") + "\n" + miolo(
    lead("O sentido está em <b>ver o trabalho bem realizado</b>."),
    intro("Na entrevista de Ikigai, Michael identifica a produção, os desafios técnicos e o reconhecimento de uma boa entrega como fontes de realização."),
    "\n".join(tab), gap=40)))
add("m-ikigai-q", citacao("m-ikigai-q", "MICHAEL",
    "Você entregar um trabalho muito difícil [...] <b>isso é muito gratificante.</b>”"))

add("m-mandala", mandala("m-mandala", "MICHAEL",
    "A mandala mostra que a realização de Michael nasce do encontro entre o fazer, a técnica, a utilidade prática do seu trabalho e o desejo de construir algo maior.",
    [("O QUE AMA", "Produzir, acompanhar o trabalho na fábrica e ver o resultado acontecer na prática."),
     ("O QUE SABE FAZER", "Executar peças, resolver desafios técnicos e acompanhar cada etapa do processo."),
     ("O QUE GERA VALOR", "Entregar trabalho bem executado, atendimento próximo e soluções adequadas para cada cliente."),
     ("O QUE DESEJA CONSTRUIR", "Crescer, gerar empregos e deixar um legado maior para a empresa.")], None))
add("m-mandala-f", destaque("m-mandala-f", NIVEL, "A MANDALA REVELA",
    "O trabalho ganha sentido quando <b>técnica, responsabilidade e resultado</b> se encontram."))

add("m-essencia", destaque("m-essencia", ESQUADRO, "ESSÊNCIA INDIVIDUAL DE MICHAEL",
    "<b>Assumir responsabilidade</b><br>pelo que entrega.",
    "O princípio que une sua trajetória é fazer o que estiver ao seu alcance para que o resultado corresponda à confiança recebida."))

add("m-reflexo", bloco("m-reflexo", f"O REFLEXO NA MARCA {B('MICHAEL')}", "O cuidado precisa chegar <b>até a última etapa</b>.",
    [("NA FÁBRICA", "Acompanhamento dos processos, investimento em tecnologia e atenção ao acabamento."),
     ("NA INSTALAÇÃO", "Orientação sobre limpeza, organização e respeito pelo espaço do cliente."),
     ("NA RELAÇÃO", "Atendimento próximo e busca pela solução que faça sentido para cada projeto.")],
    intro_txt="Michael descreve uma forma de trabalhar que vai do rigor na fabricação ao respeito dentro da casa do cliente."))
add("m-reflexo-q", citacao("m-reflexo-q", "MICHAEL", "<b>Atenda como você queira ser atendido.</b>”"))

# ---------- 02 Simone ----------
add("d2", virada("d2", "02", "SIMONE", "A história, as escolhas e os princípios que orientam sua forma de criar e cuidar.",
    "Simone no showroom, escolhendo veios ou analisando amostras de pedra com um cliente."))

add("s-historia", bloco("s-historia", "A HISTÓRIA <b>DE SIMONE</b>", "O que <b>ninguém pode tirar de nós</b>.",
    [("EDUCAÇÃO", "A mãe investia no conhecimento dos filhos, mesmo com recursos limitados."),
     ("DIGNIDADE", "Honestidade e caráter eram ensinamentos centrais."),
     ("CUIDADO", "A proteção da mãe e do irmão marcou sua forma de compreender os vínculos.")],
    intro_txt="Simone cresceu em uma família de poucos recursos, mas cercada por exemplos de esforço, cuidado e dedicação."))
add("s-historia-f", destaque("s-historia-f", BLOCO, "O QUE ISSO REVELA",
    "O valor de uma pessoa <b>não depende daquilo que ela possui</b>."))

add("s-tensoes", bloco("s-tensoes", "AS TENSÕES <b>DE SIMONE</b>", "O sucesso não justifica <b>passar por cima de ninguém</b>.",
    [("O EPISÓDIO", "Em uma função de supervisão, recusou-se a humilhar funcionários e relata ter sido dispensada."),
     ("A ESCOLHA", "Preservar a dignidade das pessoas, mesmo quando isso teve um custo profissional.")],
    intro_txt="Em sua trajetória profissional, Simone se deparou com uma maneira de liderar que contrariava seus princípios.",
    escuro_ultimo=True))
add("s-tensoes-f", destaque("s-tensoes-f", None, "O QUE ISSO REVELA",
    "Autoridade <b>não precisa significar humilhação</b>."))

add("s-padroes", bloco("s-padroes", "OS PADRÕES <b>DE SIMONE</b>", "A criação é uma forma de <b>abrir caminhos</b>.",
    [("A ARTE", "O teatro abriu espaço para a expressão e despertou a vontade de ajudar outras pessoas."),
     ("A AUTONOMIA", "O ateliê permitiu conciliar criação, trabalho e presença na família."),
     ("A PARCERIA", "Apoiou a transição profissional de Michael e sustentou a casa enquanto ele aprendia novas técnicas."),
     ("A CRIAÇÃO", "Hoje, imagina novas aplicações para os materiais, desenvolve projetos e deseja explorar o design autoral.")], gap=24))
add("s-padroes-f", destaque("s-padroes-f", LEQUE, "O QUE ISSO REVELA",
    "Criar, para Simone, é <b>transformar possibilidades em algo que tenha significado</b>."))

add("s-ikigai", bloco("s-ikigai", f"IKIGAI EMPRESARIAL {B('SIMONE')}", "Criar aquilo que <b>tem significado para as pessoas</b>.",
    [("PAIXÃO", "Criar, desenhar, imaginar possibilidades e transformar ideias em algo concreto."),
     ("MISSÃO", "Transformar espaços em lugares que aproximem pessoas e façam parte de suas histórias."),
     ("VOCAÇÃO", "Compreender desejos, enxergar possibilidades e desenvolver soluções personalizadas."),
     ("PROFISSÃO", "Unir criatividade, design, curadoria, relacionamento e gestão de negócios.")], gap=24))
add("s-ikigai-q", citacao("s-ikigai-q", "SIMONE",
    "Hoje, acredito que meu Ikigai está justamente nesse encontro: <b>criar, conectar pessoas, transformar espaços e construir algo que tenha significado.</b>”"))

add("s-mandala", mandala("s-mandala", "SIMONE",
    "A mandala mostra que a realização de Simone nasce do encontro entre criação, vínculo humano, personalização e o desejo de transformar espaços em experiências com significado.",
    [("O QUE AMA", "Criar, desenhar, imaginar possibilidades e transformar ideias em algo concreto."),
     ("O QUE SABE FAZER", "Ouvir, compreender desejos, desenvolver soluções e criar projetos personalizados."),
     ("O QUE GERA VALOR", "Oferecer curadoria, criatividade, atendimento próximo e uma experiência diferenciada."),
     ("O QUE DESEJA CONSTRUIR", "Ambientes que aproximem pessoas, gerem memórias e deixem uma marca positiva na vida dos clientes.")], None))
add("s-mandala-f", destaque("s-mandala-f", None, "A MANDALA REVELA",
    "Criar só faz sentido quando aquilo que nasce da ideia <b>passa a ter significado para alguém</b>."))

add("s-essencia", destaque("s-essencia", ESPELHO, "ESSÊNCIA INDIVIDUAL DE SIMONE",
    "<b>Dar forma a possibilidades</b><br>que tenham significado para as pessoas."))
add("s-essencia-b", destaque("s-essencia-b", None, "O PRINCÍPIO QUE UNE SUA TRAJETÓRIA",
    "A capacidade de <b>imaginar, criar e transformar</b>, tendo as pessoas como centro de suas escolhas.",
    "A integridade e o cuidado orientam o modo como ela realiza essa transformação."))

add("s-reflexo", bloco("s-reflexo", f"O REFLEXO NA MARCA {B('SIMONE')}", "Criar começa por compreender <b>quem vai viver o projeto</b>.",
    [("RECEBER", "O acolhimento e a escuta para compreender os desejos de cada cliente."),
     ("ORIENTAR", "A curadoria de pedras, a escolha dos veios e a análise de amostras no ambiente real."),
     ("CRIAR", "O desenvolvimento do decorado e a exploração de novas possibilidades de aplicação dos materiais.")]))
add("s-reflexo-f", destaque("s-reflexo-f", COZINHA, "O QUE ISSO REVELA",
    "Sua criatividade transforma escolhas de materiais em <b>soluções que fazem sentido para as pessoas</b>."))

# ---------- 03 Sociedade ----------
add("d3", virada("d3", "03", "A SOCIEDADE", "O que nasce do encontro entre duas essências.",
    "Michael e Simone juntos, diante de uma bancada instalada ou no espaço da empresa.", tam=104))

add("origem", bloco("origem", "A ORIGEM <b>DA SOCIEDADE</b>", "Antes de existir uma estrutura, <b>existia uma parceria</b>.",
    [("O COMEÇO", "Aprender com os recursos que estavam disponíveis."),
     ("O COMPROMISSO", "Investir em técnicas e equipamentos para atender a um desafio maior.")],
    intro_txt="A primeira bancada foi construída sobre baldes. Michael executava; Simone segurava. Mais tarde, o casal entregou as bancadas do Hotel Figueiras.",
    escuro_ultimo=True))
add("origem-q", section("origem-q", (
    f'<div class="d-ilus">{BALDES}</div>\n<div class="mfio"></div>\n'
    '<p class="d-cit"><span class="barra">“</span>Ele colava <b>e eu segurava.</b><span class="barra">”</span></p>\n'
    '<p class="d-rot">| NA VOZ DE SIMONE, SOBRE A PRIMEIRA BANCADA</p>'), "destaque"))

# Complementaridade em diagrama: dois círculos
DOIS = ('<svg viewBox="0 0 760 440" aria-label="Dois círculos que se cruzam: Simone, Michael e o que compartilham">'
        '<circle cx="260" cy="220" r="210" fill="#eeece4" stroke="#152535" stroke-width="2.5"/>'
        '<circle cx="500" cy="220" r="210" fill="none" stroke="#152535" stroke-width="2.5"/>'
        '<path d="M380 48 A210 210 0 0 1 380 392 A210 210 0 0 1 380 48 Z" fill="#152535"/>'
        '</svg>')
dois = ('<div class="dois">' + DOIS +
        '<p class="dois-rot" style="left:80px;top:202px;width:180px;color:#152535">SIMONE</p>'
        '<p class="dois-rot" style="left:500px;top:202px;width:190px;color:#152535">MICHAEL</p>'
        '<p class="dois-rot" style="left:300px;top:186px;width:160px;color:#df8a53">EM<br>COMUM</p>'
        '</div>')
col = lambda r, t, extra="": f'<div class="m-item" style="width:420px{extra}"><p class="rot">| {r}</p><p class="c30">{t}</p></div>'
add("complementaridade", section("complementaridade", cab("A <b>COMPLEMENTARIDADE</b>") + "\n" + miolo(
    lead("Da possibilidade <b>à realização</b>."),
    '<div style="display:flex;align-items:center;gap:62px;width:1704px">'
    + col("SIMONE", "Amplia as possibilidades por meio da criação, da escuta, da curadoria e da visão de negócio.")
    + dois
    + col("MICHAEL", "Encontra caminhos técnicos para materializá-las, com domínio dos processos e responsabilidade pelo resultado.")
    + '</div>', gap=36)))
add("compartilham", destaque("compartilham", None, "O QUE COMPARTILHAM",
    "Criatividade, exigência com a qualidade e <b>compromisso com a confiança de quem os procura</b>.",
    "Duas formas de criar e realizar, conectadas pelo significado da entrega."))

add("continuidade", bloco("continuidade", "O DESAFIO <b>DA CONTINUIDADE</b>", "O que os trouxe até aqui <b>precisa existir além dos dois</b>.",
    [("MICHAEL", "Relata a dificuldade de sair da operação, delegar e formar pessoas com seu padrão de acabamento."),
     ("SIMONE", "Após um período afastada e um acidente de Michael, retornou para fortalecer sua participação na gestão.")],
    intro_txt="A evolução da empresa colocou os fundadores diante de um novo desafio: preservar o padrão de entrega sem depender integralmente da presença de cada um."))
add("continuidade-f", destaque("continuidade-f", SERIE, "O DESAFIO",
    "Transformar princípios pessoais em <b>práticas que tenham continuidade</b>."))

# ---------- 04 MS Noble ----------
add("d4", virada("d4", "04", "A ESSÊNCIA<br>DA MS NOBLE", "Como os princípios dos fundadores se manifestam na marca.",
    "Detalhe de uma superfície da MS Noble instalada em um ambiente real, com o veio da pedra em evidência.", tam=96))

pr = ['<div class="cartoes" style="gap:20px;align-items:stretch">']
for i, (r, t, il) in enumerate([("IMAGINAR", "Escutar o cliente, explorar alternativas e orientar a escolha das superfícies.", CROQUI),
                                ("MATERIALIZAR", "Investigar soluções técnicas, aprimorar processos e executar com critério.", CORTE),
                                ("CUIDAR", "Respeitar o espaço do cliente na instalação e buscar soluções diante de problemas.", INSTALADA)]):
    if i:
        pr.append('<p class="op" style="align-self:center">›</p>')
    pr.append(f'<div class="cartao"><div class="etapa-ilus">{il}</div><p class="rot">| 0{i+1} {r}</p><p class="c30">{t}</p></div>')
pr.append("</div>")
add("pratica", section("pratica", cab("A ESSÊNCIA <b>NA PRÁTICA</b>") + "\n" + miolo(
    lead("Da ideia <b>ao que as pessoas vão viver</b>."), "\n".join(pr), gap=40)))
add("pratica-f", destaque("pratica-f", COZINHA, "O QUE ISSO REVELA",
    "O resultado do trabalho passa a fazer parte <b>do cotidiano de quem confiou seu projeto à empresa</b>."))

# Essência da MS Noble: frase sozinha, depois o encontro em três círculos
add("essencia", section("essencia", (
    '<div class="mfio"></div>\n<p class="d-rot">| ESSÊNCIA DA MS NOBLE</p>\n'
    '<p class="d-frase" style="font-size:76px;line-height:1.22">'
    '<b>Materializar possibilidades</b> com responsabilidade por aquilo que as pessoas vão viver.</p>'), "destaque"))

TRES = ('<svg viewBox="0 0 640 600" style="width:640px;height:600px" aria-label="Três círculos que se cruzam: criação, domínio técnico e compromisso com as pessoas">'
        '<circle cx="320" cy="210" r="150" fill="none" stroke="#152535" stroke-width="2.5"/>'
        '<circle cx="235" cy="360" r="150" fill="none" stroke="#152535" stroke-width="2.5"/>'
        '<circle cx="405" cy="360" r="150" fill="none" stroke="#152535" stroke-width="2.5"/>'
        '<circle cx="320" cy="310" r="16" fill="#d86f2a"/></svg>')
tres = ('<div class="dois" style="width:640px;height:600px">' + TRES +
        '<p class="dois-rot" style="left:200px;top:8px;width:240px;color:#d86f2a">CRIAÇÃO</p>'
        '<p class="dois-rot" style="left:75px;top:526px;width:200px;color:#d86f2a">DOMÍNIO<br>TÉCNICO</p>'
        '<p class="dois-rot" style="left:290px;top:526px;width:340px;color:#d86f2a">COMPROMISSO<br>COM AS PESSOAS</p>'
        '</div>')
add("essencia-b", section("essencia-b", cab("DE ONDE <b>ELA NASCE</b>") + "\n" + miolo(
    '<div style="display:flex;align-items:center;gap:96px;width:1704px">' + tres +
    '<div style="display:flex;flex-direction:column;gap:32px;width:968px">'
    '<p class="f44">A MS Noble nasce do encontro entre <b>a criação, o domínio técnico e o compromisso com as pessoas</b>.</p>'
    '<div class="mfio"></div>'
    '<p class="c30 apoio" style="font-size:34px">O significado da entrega ultrapassa a superfície produzida: está também naquilo que ela torna possível na vida de quem a recebe.</p>'
    '</div></div>')))

cl = ['<div class="cartoes" style="gap:20px;align-items:stretch">']
for i, (r, t) in enumerate([("ESSÊNCIA", "O que a marca é na sua raiz."),
                            ("CLAREZA", "O que a marca representa e como se posiciona."),
                            ("DIREÇÃO", "Como a marca vai se expressar no mundo.")]):
    if i:
        cl.append('<p class="op" style="align-self:center">›</p>')
    c = "cartao-escuro" if i == 0 else "cartao"
    numc = ' style="color:#df8a53"' if i == 0 else ""
    cl.append(f'<div class="{c}"><p class="num"{numc}>0{i+1}</p><p class="rot">| {r}</p><p class="c30">{t}</p></div>')
cl.append("</div>")
add("proximo", section("proximo", cab("DA ESSÊNCIA <b>À CLAREZA</b>") + "\n" + miolo(
    lead("A partir daqui, a MS Noble tem uma raiz a reconhecer <b>e uma inteligência a construir</b>."),
    "\n".join(cl), gap=48)))
add("proximo-f", destaque("proximo-f", None, "O PRÓXIMO PASSO",
    "Transformar essa essência em <b>Base Estratégica da Marca</b>."))

add("obrigada", section("obrigada", (
    f'<div style="position:absolute;left:1150px;top:300px;width:662px;height:258px">{COZINHA.replace("<svg ", "<svg style=\'width:662px;height:258px\' ")}</div>\n'
    '<h1 style="font-size:120px;font-weight:600;line-height:1;letter-spacing:2px;width:1000px">MUITO<br>OBRIGADA!</h1>\n'
    '<p class="c38" style="width:1000px;padding:56px 0px 0px">MS NOBLE <span class="barra">|</span> <b>Michael e Simone</b></p>\n'
    f'<div style="display:flex;align-items:center;gap:40px;padding:88px 0px 0px"><img src="{LOGO}" alt="KA Inteligência para Marcas" style="width:390px;height:124px;object-fit:contain"><div style="width:2px;height:110px;background:#d86f2a"></div><p style="font-size:32px;font-weight:300;line-height:1.3;width:224px;white-space:nowrap">Método <b>Marca</b><br><b>com Essência©</b></p></div>'),
    "limpa", com_rodape=False))

slides = S
for f_ in os.listdir(os.path.join(P, "slides")):
    os.remove(os.path.join(P, "slides", f_))
for id_, html in slides:
    with open(os.path.join(P, "slides", f"{id_}.html"), "w") as f:
        f.write(html)
with open(os.path.join(ROOT, "..", "references", "deck-base.css")) as f:
    base = f.read()
with open(os.path.join(P, "deck.css"), "w") as f:
    f.write(base + CSS_EXTRA)
order = [s[0] for s in slides]
deck = {
    "v": 5, "createdOnFiles": {"v": 1, "at": "2026-12-03T12:00:00Z"}, "lists": "css",
    "format": {"v": 1, "shared": ["project/deck.css"]},
    "title": "Revelação de Essência · MS Noble", "cover": "cover", "order": order,
    "sections": {
        "s0": {"description": "Capa, o que é a etapa, o método e o sumário.", "start": "cover"},
        "s1": {"description": "Essência individual de Michael.", "start": "d1"},
        "s2": {"description": "Essência individual de Simone.", "start": "d2"},
        "s3": {"description": "A sociedade: origem, complementaridade e continuidade.", "start": "d3"},
        "s4": {"description": "A essência da MS Noble, o próximo passo e o encerramento.", "start": "d4"},
    },
    "faces": {"outfit": {"family": "Outfit", "href": "https://fonts.googleapis.com/css2?family=Outfit:wght@200..800&display=swap"}},
    "designSystems": [{"title": "KA Inteligência para Marcas", "namespace": "ka",
                       "artifact": "https://claude.ai/artifact/8HrScjk4MGDDcMycSQLhNN",
                       "version": None, "copiedAt": "2026-12-03T12:00:00Z"}],
}
with open(os.path.join(P, "deck.json"), "w") as f:
    json.dump(deck, f, ensure_ascii=False, indent=2)
print(len(order), "slides")
