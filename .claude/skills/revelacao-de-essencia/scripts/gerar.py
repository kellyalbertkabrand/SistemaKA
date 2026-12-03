#!/usr/bin/env python3
"""Gera o deck Revelação de Essência · MS Noble no padrão KA."""
import json, os, datetime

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
        f'<p class="c28 apoio" style="width:1704px">{intro_txt}</p>', linha,
        faixa("A MANDALA REVELA", revela), gap=24)
    return section(id_, corpo)

slides = []

# 01 Capa
slides.append(("cover", section("cover", (
    '<h1 style="font-size:110px;font-weight:300;line-height:1.02;letter-spacing:3px;width:1704px">REVELAÇÃO<br><b>DE ESSÊNCIA</b></h1>\n'
    '<p style="font-size:60px;font-weight:300;line-height:1.2;width:1704px;padding:40px 0px 0px"><b>Michael e Simone</b> <span class="barra">|</span> MS Noble</p>\n'
    f'<div style="display:flex;align-items:center;gap:40px;padding:88px 0px 0px"><img src="{LOGO}" alt="KA Inteligência para Marcas" style="width:340px;height:108px;object-fit:contain"><div style="width:2px;height:96px;background:#d86f2a"></div><p style="font-size:32px;font-weight:300;line-height:1.3;width:224px;white-space:nowrap">Método <b>Marca</b><br><b>com Essência©</b></p><div style="width:2px;height:96px;background:#d86f2a"></div><p style="font-size:24px;font-weight:500;line-height:1.4;width:300px;letter-spacing:6px;white-space:nowrap">DEZEMBRO/2026</p></div>'),
    "limpa", notas="Revelação de Essência de Michael e Simone, fundadores da MS Noble. Método Marca com Essência©. KA | Inteligência para Marcas.",
    com_rodape=False)))

# 02 O que esta etapa é
slides.append(("etapa", section("etapa", cab("REVELAÇÃO <b>DE ESSÊNCIA</b>") + "\n" + (
    '<div class="miolo" style="align-items:flex-start;gap:36px">\n'
    '<p class="rot">| O QUE ESTA ETAPA É</p>\n<div class="mfio"></div>\n'
    '<p class="frase-esq" style="width:1400px">A investigação da <b>origem identitária da marca</b> a partir de quem a criou.</p>\n</div>'))))

# 03 Como chegamos
eq = ['<div style="display:flex;align-items:center;gap:20px;width:1704px">']
for i, n in enumerate(["História", "Tensões", "Padrões", "IKIGAI Empresarial"]):
    if i:
        eq.append('<p class="op">+</p>')
    eq.append(f'<div class="eq-card"><p class="num">0{i+1}</p><p class="eq-nome">{n}</p></div>')
eq.append("</div>")
res = ('<div style="display:flex;align-items:center;gap:20px;width:1704px"><p class="op">=</p>'
       '<div class="cartao-escuro" style="flex-direction:row;align-items:center;gap:56px;padding:40px 48px">'
       '<p style="font-size:44px;font-weight:600;line-height:1.15;width:440px;flex:none">Essência da marca</p>'
       '<div style="width:2px;height:96px;background:#df8a53;flex:none"></div>'
       '<p class="c30" style="color:#eeece4">Como as notas de um perfume: <b style="color:#f8f7f2">é preciso conhecê-las para trabalhar com elas.</b></p></div></div>')
slides.append(("metodo", section("metodo", cab("COMO CHEGAMOS À <b>ESSÊNCIA DA MARCA?</b>") + "\n" + miolo(
    '<p class="rot" style="width:1704px">| ATRAVÉS DA</p>', "\n".join(eq), res, gap=36))))

# 04 Sumário
itens_sum = ["Essência individual <span class=\"barra\">|</span> <b>Michael</b>",
             "Essência individual <span class=\"barra\">|</span> <b>Simone</b>",
             "<b>A sociedade</b>", "<b>A essência da MS Noble</b>"]
lin = ['<div class="linhas" style="width:1500px">']
for i, t in enumerate(itens_sum):
    lin.append(f'<div class="linha" style="padding:26px 0px;gap:40px"><p class="num" style="width:100px;font-size:48px">0{i+1}</p><p style="font-size:48px;font-weight:300;line-height:1.25;width:1300px">{t}</p></div>')
lin.append("</div>")
slides.append(("sumario", section("sumario", cab("<b>SUMÁRIO</b>") + "\n" + miolo("\n".join(lin)))))

# 05 Virada Michael
slides.append(("d1", virada("d1", "01", "MICHAEL", "A trajetória, as inquietações e o sentido que orientam sua forma de trabalhar.",
    "Michael na fábrica, acompanhando de perto a produção ou o acabamento de uma bancada.")))

# 06 História de Michael
slides.append(("m-historia", section("m-historia", cab("A HISTÓRIA <b>DE MICHAEL</b>") + "\n" + miolo(
    lead("O conhecimento <b>nasceu do fazer</b>."),
    intro("Michael cresceu acompanhando mudanças e recomeços familiares. Iniciou na construção civil como ajudante de pedreiro e se tornou azulejista."),
    cartoes([("APRENDER", "Anos de trabalho na construção civil e domínio do revestimento."),
             ("EVOLUIR", "Em Santa Catarina, aprendeu a transformar porcelanato em bancadas."),
             ("RECOMEÇAR", "Na pandemia, retornou a Primavera do Leste e retomou o trabalho apoiado na reputação construída.")]),
    faixa("O QUE ISSO REVELA", "O trabalho das mãos se tornou conhecimento que abriu novas possibilidades.")))))

# 07 Tensões de Michael
slides.append(("m-tensoes", section("m-tensoes", cab("AS TENSÕES <b>DE MICHAEL</b>") + "\n" + miolo(
    lead("Quando o que existe não resolve, <b>ele procura outra forma</b>."),
    intro("Ao perceber que o adesivo convencional podia permitir o desprendimento de partes da bancada, Michael buscou uma solução mais resistente."),
    cartoes([("O INCÔMODO", "Um problema de acabamento também representava risco de acidente."),
             ("A RESPOSTA", "Estudou, testou e desenvolveu ajustes para uma formulação de adesivo.")], escuro_ultimo=True),
    faixa("O QUE ISSO REVELA", "Não aceitar um problema como parte inevitável do trabalho.")))))

# 08 Padrões de Michael
slides.append(("m-padroes", section("m-padroes", cab("OS PADRÕES <b>DE MICHAEL</b>") + "\n" + miolo(
    lead("A entrega <b>vale mais do que a promessa</b>."),
    intro("A mesma exigência aparece em momentos distintos de sua atuação."),
    cartoes([("PRECISÃO", "Desenvolveu uma técnica para padronizar degraus e acabamentos em porcelanato."),
             ("CRITÉRIO", "Interrompeu temporariamente a marmoraria quando não encontrava profissionais com o acabamento desejado."),
             ("RESPONSABILIDADE", "Relata orientar o cliente mesmo quando a solução mais adequada exige indicar outra empresa.")]),
    faixa("O QUE ISSO REVELA", "Seu padrão de trabalho não se encerra na produção da peça.")))))

# 09 Ikigai Michael (tabela)
tab = ['<div class="tabela">']
for r, t in [("O QUE AMA", "Trabalhar, produzir e acompanhar o que acontece na fábrica."),
             ("O QUE SABE FAZER", "Produzir peças e acompanhar cada etapa do processo."),
             ("O QUE GERA VALOR", "Trabalho bem executado, atendimento e soluções adequadas."),
             ("O QUE DESEJA CONSTRUIR", "Crescer, gerar empregos e deixar um legado maior para a empresa.")]:
    tab.append(f'<div class="tab-lin" style="padding:16px 0px"><p class="rot" style="width:480px;flex:none">| {r}</p><p class="c30" style="width:1184px">{t}</p></div>')
tab.append("</div>")
slides.append(("m-ikigai", section("m-ikigai", cab("IKIGAI EMPRESARIAL <span class=\"barra\">|</span> <b>MICHAEL</b>") + "\n" + miolo(
    lead("O sentido está em <b>ver o trabalho bem realizado</b>."),
    intro("Na entrevista de Ikigai, Michael identifica a produção, os desafios técnicos e o reconhecimento de uma boa entrega como fontes de realização."),
    "\n".join(tab),
    faixa("NA VOZ DE MICHAEL", "“Você entregar um trabalho muito difícil [...] <b>isso é muito gratificante.</b>”", citacao=True)))))

# 10 Mandala Michael
slides.append(("m-mandala", mandala("m-mandala", "MICHAEL",
    "A mandala mostra que a realização de Michael nasce do encontro entre o fazer, a técnica, a utilidade prática do seu trabalho e o desejo de construir algo maior.",
    [("O QUE AMA", "Produzir, acompanhar o trabalho na fábrica e ver o resultado acontecer na prática."),
     ("O QUE SABE FAZER", "Executar peças, resolver desafios técnicos e acompanhar cada etapa do processo."),
     ("O QUE GERA VALOR", "Entregar trabalho bem executado, atendimento próximo e soluções adequadas para cada cliente."),
     ("O QUE DESEJA CONSTRUIR", "Crescer, gerar empregos e deixar um legado maior para a empresa.")],
    "O trabalho ganha sentido quando técnica, responsabilidade e resultado se encontram.")))

# 11 Essência individual Michael
slides.append(("m-essencia", essencia("m-essencia", "ESSÊNCIA INDIVIDUAL <b>DE MICHAEL</b>", "O PRINCÍPIO",
    "<b>Assumir responsabilidade</b><br>pelo que entrega.",
    "O princípio que une sua trajetória é fazer o que estiver ao seu alcance para que o resultado corresponda à confiança recebida.")))

# 12 Reflexo na marca Michael
slides.append(("m-reflexo", section("m-reflexo", cab("O REFLEXO NA MARCA <span class=\"barra\">|</span> <b>MICHAEL</b>") + "\n" + miolo(
    lead("O cuidado precisa chegar <b>até a última etapa</b>."),
    intro("Michael descreve uma forma de trabalhar que vai do rigor na fabricação ao respeito dentro da casa do cliente."),
    cartoes([("NA FÁBRICA", "Acompanhamento dos processos, investimento em tecnologia e atenção ao acabamento."),
             ("NA INSTALAÇÃO", "Orientação sobre limpeza, organização e respeito pelo espaço do cliente."),
             ("NA RELAÇÃO", "Atendimento próximo e busca pela solução que faça sentido para cada projeto.")]),
    faixa("NA VOZ DE MICHAEL", "“<b>Atenda como você queira ser atendido.</b>”", citacao=True)))))

# 13 Virada Simone
slides.append(("d2", virada("d2", "02", "SIMONE", "A história, as escolhas e os princípios que orientam sua forma de criar e cuidar.",
    "Simone no showroom, escolhendo veios ou analisando amostras de pedra com um cliente.")))

# 14 História de Simone
slides.append(("s-historia", section("s-historia", cab("A HISTÓRIA <b>DE SIMONE</b>") + "\n" + miolo(
    lead("O que <b>ninguém pode tirar de nós</b>."),
    intro("Simone cresceu em uma família de poucos recursos, mas cercada por exemplos de esforço, cuidado e dedicação."),
    cartoes([("EDUCAÇÃO", "A mãe investia no conhecimento dos filhos, mesmo com recursos limitados."),
             ("DIGNIDADE", "Honestidade e caráter eram ensinamentos centrais."),
             ("CUIDADO", "A proteção da mãe e do irmão marcou sua forma de compreender os vínculos.")]),
    faixa("O QUE ISSO REVELA", "O valor de uma pessoa não depende daquilo que ela possui.")))))

# 15 Tensões de Simone
slides.append(("s-tensoes", section("s-tensoes", cab("AS TENSÕES <b>DE SIMONE</b>") + "\n" + miolo(
    lead("O sucesso não justifica <b>passar por cima de ninguém</b>."),
    intro("Em sua trajetória profissional, Simone se deparou com uma maneira de liderar que contrariava seus princípios."),
    cartoes([("O EPISÓDIO", "Em uma função de supervisão, recusou-se a humilhar funcionários e relata ter sido dispensada."),
             ("A ESCOLHA", "Preservar a dignidade das pessoas, mesmo quando isso teve um custo profissional.")], escuro_ultimo=True),
    faixa("O QUE ISSO REVELA", "Autoridade não precisa significar humilhação.")))))

# 16 Padrões de Simone
slides.append(("s-padroes", section("s-padroes", cab("OS PADRÕES <b>DE SIMONE</b>") + "\n" + miolo(
    lead("A criação é uma forma de <b>abrir caminhos</b>."),
    cartoes([("A ARTE", "O teatro abriu espaço para a expressão e despertou a vontade de ajudar outras pessoas."),
             ("A AUTONOMIA", "O ateliê permitiu conciliar criação, trabalho e presença na família."),
             ("A PARCERIA", "Apoiou a transição profissional de Michael e sustentou a casa enquanto ele aprendia novas técnicas."),
             ("A CRIAÇÃO", "Hoje, imagina novas aplicações para os materiais, desenvolve projetos e deseja explorar o design autoral.")], gap=24),
    faixa("O QUE ISSO REVELA", "Criar, para Simone, é transformar possibilidades em algo que tenha significado.")))))

# 17 Ikigai Simone
slides.append(("s-ikigai", section("s-ikigai", cab("IKIGAI EMPRESARIAL <span class=\"barra\">|</span> <b>SIMONE</b>") + "\n" + miolo(
    lead("Criar aquilo que <b>tem significado para as pessoas</b>."),
    cartoes([("PAIXÃO", "Criar, desenhar, imaginar possibilidades e transformar ideias em algo concreto."),
             ("MISSÃO", "Transformar espaços em lugares que aproximem pessoas e façam parte de suas histórias."),
             ("VOCAÇÃO", "Compreender desejos, enxergar possibilidades e desenvolver soluções personalizadas."),
             ("PROFISSÃO", "Unir criatividade, design, curadoria, relacionamento e gestão de negócios.")], gap=24),
    faixa("NA VOZ DE SIMONE", "“Hoje, acredito que meu Ikigai está justamente nesse encontro: <b>criar, conectar pessoas, transformar espaços e construir algo que tenha significado.</b>”", citacao=True)))))

# 18 Mandala Simone
slides.append(("s-mandala", mandala("s-mandala", "SIMONE",
    "A mandala mostra que a realização de Simone nasce do encontro entre criação, vínculo humano, personalização e o desejo de transformar espaços em experiências com significado.",
    [("O QUE AMA", "Criar, desenhar, imaginar possibilidades e transformar ideias em algo concreto."),
     ("O QUE SABE FAZER", "Ouvir, compreender desejos, desenvolver soluções e criar projetos personalizados."),
     ("O QUE GERA VALOR", "Oferecer curadoria, criatividade, atendimento próximo e uma experiência diferenciada."),
     ("O QUE DESEJA CONSTRUIR", "Ambientes que aproximem pessoas, gerem memórias e deixem uma marca positiva na vida dos clientes.")],
    "Criar só faz sentido quando aquilo que nasce da ideia passa a ter significado para alguém.")))

# 19 Essência individual Simone
slides.append(("s-essencia", essencia("s-essencia", "ESSÊNCIA INDIVIDUAL <b>DE SIMONE</b>", "O PRINCÍPIO",
    "<b>Dar forma a possibilidades</b><br>que tenham significado para as pessoas.",
    "O princípio que une sua trajetória é a capacidade de imaginar, criar e transformar, tendo as pessoas como centro de suas escolhas. A integridade e o cuidado orientam o modo como ela realiza essa transformação.")))

# 20 Reflexo na marca Simone
slides.append(("s-reflexo", section("s-reflexo", cab("O REFLEXO NA MARCA <span class=\"barra\">|</span> <b>SIMONE</b>") + "\n" + miolo(
    lead("Criar começa por compreender <b>quem vai viver o projeto</b>."),
    cartoes([("RECEBER", "O acolhimento e a escuta para compreender os desejos de cada cliente."),
             ("ORIENTAR", "A curadoria de pedras, a escolha dos veios e a análise de amostras no ambiente real."),
             ("CRIAR", "O desenvolvimento do decorado e a exploração de novas possibilidades de aplicação dos materiais.")]),
    faixa("O QUE ISSO REVELA", "Sua criatividade transforma escolhas de materiais em soluções que fazem sentido para as pessoas.")))))

# 21 Virada Sociedade
slides.append(("d3", virada("d3", "03", "A SOCIEDADE", "O que nasce do encontro entre duas essências.",
    "Michael e Simone juntos, diante de uma bancada instalada ou no espaço da empresa.", tam=104)))

# 22 Origem da sociedade
slides.append(("origem", section("origem", cab("A ORIGEM <b>DA SOCIEDADE</b>") + "\n" + miolo(
    lead("Antes de existir uma estrutura, <b>existia uma parceria</b>."),
    intro("A primeira bancada foi construída sobre baldes. Michael executava; Simone segurava. Mais tarde, o casal entregou as bancadas do Hotel Figueiras."),
    cartoes([("O COMEÇO", "Aprender com os recursos que estavam disponíveis."),
             ("O COMPROMISSO", "Investir em técnicas e equipamentos para atender a um desafio maior.")], escuro_ultimo=True),
    faixa("NA VOZ DE SIMONE", "“<b>Ele colava e eu segurava.</b>”", citacao=True)))))

# 23 Complementaridade
slides.append(("complementaridade", section("complementaridade", cab("A <b>COMPLEMENTARIDADE</b>") + "\n" + miolo(
    lead("Da possibilidade <b>à realização</b>."),
    cartoes([("SIMONE", "Amplia as possibilidades por meio da criação, da escuta, da curadoria e da visão de negócio."),
             ("MICHAEL", "Encontra caminhos técnicos para materializá-las, com domínio dos processos e responsabilidade pelo resultado."),
             ("O QUE COMPARTILHAM", "Criatividade, exigência com a qualidade e compromisso com a confiança de quem os procura.")], escuro_ultimo=True),
    faixa("O QUE ISSO REVELA", "Duas formas de criar e realizar, conectadas pelo significado da entrega.")))))

# 24 Desafio da continuidade
slides.append(("continuidade", section("continuidade", cab("O DESAFIO <b>DA CONTINUIDADE</b>") + "\n" + miolo(
    lead("O que os trouxe até aqui <b>precisa existir além dos dois</b>."),
    intro("A evolução da empresa colocou os fundadores diante de um novo desafio: preservar o padrão de entrega sem depender integralmente da presença de cada um."),
    cartoes([("MICHAEL", "Relata a dificuldade de sair da operação, delegar e formar pessoas com seu padrão de acabamento."),
             ("SIMONE", "Após um período afastada e um acidente de Michael, retornou para fortalecer sua participação na gestão.")]),
    faixa("O DESAFIO", "Transformar princípios pessoais em práticas que tenham continuidade.")))))

# 25 Virada MS Noble
slides.append(("d4", virada("d4", "04", "A ESSÊNCIA<br>DA MS NOBLE", "Como os princípios dos fundadores se manifestam na marca.",
    "Detalhe de uma superfície da MS Noble instalada em um ambiente real, com o veio da pedra em evidência.", tam=96)))

# 26 Essência na prática
pr = ['<div class="cartoes" style="gap:20px;align-items:stretch">']
for i, (r, t) in enumerate([("IMAGINAR", "Escutar o cliente, explorar alternativas e orientar a escolha das superfícies."),
                            ("MATERIALIZAR", "Investigar soluções técnicas, aprimorar processos e executar com critério."),
                            ("CUIDAR", "Respeitar o espaço do cliente na instalação e buscar soluções diante de problemas.")]):
    if i:
        pr.append('<p class="op" style="align-self:center">›</p>')
    pr.append(f'<div class="cartao"><p class="num">0{i+1}</p><p class="rot">| {r}</p><p class="c30">{t}</p></div>')
pr.append("</div>")
slides.append(("pratica", section("pratica", cab("A ESSÊNCIA <b>NA PRÁTICA</b>") + "\n" + miolo(
    lead("Da ideia <b>ao que as pessoas vão viver</b>."),
    "\n".join(pr),
    faixa("O QUE ISSO REVELA", "O resultado do trabalho passa a fazer parte do cotidiano de quem confiou seu projeto à empresa.")))))

# 27 Essência da MS Noble
slides.append(("essencia", essencia("essencia", "ESSÊNCIA <b>DA MS NOBLE</b>", "A ESSÊNCIA DA MARCA",
    "<b>Materializar possibilidades</b> com responsabilidade por aquilo que as pessoas vão viver.",
    "A MS Noble nasce do encontro entre a criação, o domínio técnico e o compromisso com as pessoas. O significado da entrega ultrapassa a superfície produzida: está também naquilo que ela torna possível na vida de quem a recebe.")))

# 28 Da essência à clareza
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
slides.append(("proximo", section("proximo", cab("DA ESSÊNCIA <b>À CLAREZA</b>") + "\n" + miolo(
    lead("A partir daqui, a MS Noble tem uma raiz a reconhecer <b>e uma inteligência a construir</b>."),
    "\n".join(cl),
    faixa("PRÓXIMO PASSO", "Transformar essa essência em Base Estratégica da Marca.")))))

# 29 Obrigada
slides.append(("obrigada", section("obrigada", (
    '<h1 style="font-size:120px;font-weight:600;line-height:1;letter-spacing:2px;width:1200px">MUITO<br>OBRIGADA!</h1>\n'
    '<p class="c38" style="width:1200px;padding:56px 0px 0px">MS NOBLE <span class="barra">|</span> <b>Michael e Simone</b></p>\n'
    f'<div style="display:flex;align-items:center;gap:40px;padding:88px 0px 0px"><img src="{LOGO}" alt="KA Inteligência para Marcas" style="width:390px;height:124px;object-fit:contain"><div style="width:2px;height:110px;background:#d86f2a"></div><p style="font-size:32px;font-weight:300;line-height:1.3;width:224px;white-space:nowrap">Método <b>Marca</b><br><b>com Essência©</b></p></div>'),
    "limpa", com_rodape=False)))

for id_, html in slides:
    with open(os.path.join(P, "slides", f"{id_}.html"), "w") as f:
        f.write(html)

with open(os.path.join(ROOT, "..", "references", "deck-base.css")) as f:
    base = f.read()
with open(os.path.join(P, "deck.css"), "w") as f:
    f.write(base + CSS_EXTRA)

order = [s[0] for s in slides]
deck = {
    "v": 5,
    "createdOnFiles": {"v": 1, "at": "2026-12-03T12:00:00Z"},
    "lists": "css",
    "format": {"v": 1, "shared": ["project/deck.css"]},
    "title": "Revelação de Essência · MS Noble",
    "cover": "cover",
    "order": order,
    "sections": {
        "s0": {"description": "Capa, o que é a etapa, o método e o sumário.", "start": "cover"},
        "s1": {"description": "Essência individual de Michael: história, tensões, padrões, Ikigai e reflexo na marca.", "start": "d1"},
        "s2": {"description": "Essência individual de Simone: história, tensões, padrões, Ikigai e reflexo na marca.", "start": "d2"},
        "s3": {"description": "A sociedade: origem, complementaridade e o desafio da continuidade.", "start": "d3"},
        "s4": {"description": "A essência da MS Noble, o próximo passo e o encerramento.", "start": "d4"},
    },
    "faces": {"outfit": {"family": "Outfit", "href": "https://fonts.googleapis.com/css2?family=Outfit:wght@200..800&display=swap"}},
    "designSystems": [{"title": "KA Inteligência para Marcas", "namespace": "ka",
                        "artifact": "https://claude.ai/artifact/8HrScjk4MGDDcMycSQLhNN",
                        "version": None, "copiedAt": "2026-12-03T12:00:00Z"}],
}
with open(os.path.join(P, "deck.json"), "w") as f:
    json.dump(deck, f, ensure_ascii=False, indent=2)
print(len(order), "slides:", order)
