# Conecta — Símbolo e Logo

> Arte oficial em `public/clientes/conecta/`. Código: `ConectaLogo.tsx`.
> **Nunca** recriar como SVG aproximado — usar sempre os PNGs oficiais.

## 1. O símbolo

Uma **espiral "C"** — um traço contínuo que enrola formando um C com um miolo
em espiral (dá a ideia de conexão/movimento). É a marca máxima do Conecta e
funciona sozinho (avatar, capa de destaque, assinatura).

## 2. Arquivos

| Arquivo | O que é | Cor |
| --- | --- | --- |
| `conecta-simbolo.png` | só o símbolo | Turquesa `#00CEC9` |
| `conecta-simbolo-branco.png` | só o símbolo | Branco |
| `conecta-simbolo-marinho.png` | só o símbolo | Navy `#1B2A4A` |
| `conecta-wordmark.png` | palavra "CONECTA" | Turquesa |
| `conecta-wordmark-branco.png` | palavra "CONECTA" | Branco |
| `conecta-wordmark-marinho.png` | palavra "CONECTA" | Navy |

Proporção do wordmark: `2517 / 420` (largura/altura).

### ⚠️ O wordmark veio CORTADO — restaurado em dez/2026

Os arquivos oficiais do wordmark traziam os fundos arredondados do **C**, do
**O** e do **C de ECTA** **cortados em linha reta**, nas três cores. Não era
desenho da marca nem bug do código: a prova é o alfa. Nas letras de base reta
(N, E, T) a borda termina com antialias (`78 → 58 → 37 → 24 → 15 → 0`); nas
redondas ia de `244` para `0` de uma linha para a outra — corte duro. O arquivo
foi rasterizado numa moldura que comeu a sobra das curvas e depois recebeu
margem transparente por baixo, escondendo a origem do problema.

**Como foi restaurado:** espelhando o TOPO intacto de cada letra redonda sobre o
centro dela (interpolação subpixel). O método se valida sozinho — espelhando a
parte de baixo que SOBROU, o encaixe deu **0,9896 (C)**, **0,9943 (O)** e
**0,9890 (C de ECTA)**, e as três letras concordaram no centro (y ≈ 213) e no
que faltava (~17 px). Controle: as letras de base reta pontuam 0,57–0,82 no
mesmo teste, ou seja, ele discrimina de verdade e os 0,99 não são sorte.

O PNG passou de **400 → 420 px** de altura para caber a curva. Quem depende
dessa proporção foi ajustado junto, de modo que a letra sai do MESMO tamanho e
na MESMA linha de base de antes: `RATIO_WORDMARK`, `FATOR_WORD` (0,44 → 0,462)
e `FOLGA_TAG` (0,08 → 0,058) em `ConectaLogo.tsx`, e `proporcao` em
`src/templates/logos.ts`.

> O ideal continua sendo o arquivo ORIGINAL sem corte, com quem desenhou o
> logo. Isto é restauro de arte danificada, não a arte original.

## 3. Lockup (símbolo + palavra + tagline)

Componente `ConectaLogo` monta: **símbolo** + **CONECTA** + a tagline
**"NÚCLEO DE NEGÓCIOS ACIGRA"** (maiúsculas, espaçada).

- Prop `cor`: `'auto'` (segue o fundo) · `'branco'` · `'turquesa'` · `'navy'`.
  - `auto` = **branco** no fundo escuro (com leve sombra) / **turquesa** no claro.
- Prop `altura` controla o tamanho; a tagline e o wordmark escalam junto.
- Nos cards, a **cor do logo** é um controle (`cor_logo`): Automático ou fixa.

## 4. Assinatura discreta (só o ícone)

`ConectaIconeAssinatura` usa só o símbolo, com opacidade baixa, para assinar o
rodapé de alguns cards (ex.: o selo do card com foto no modo claro).

## 5. Regras de uso

- Fundo escuro → símbolo **branco** ou **turquesa**.
- Fundo claro → símbolo **navy** (ou turquesa).
- Turquesa como fundo → símbolo **navy** (contraste).
- Manter o símbolo **centralizado** e com respiro; não distorcer (usa
  `object-fit: contain`).

---

## Faixa dos parceiros (Conecta · ACIGRA · Empreender)

Arquivo oficial da KA (dez/2026), usado nos vídeos do núcleo e agora no card
`conecta-parceiros`. A tira veio como **um PNG branco de uma cor só**, com os
três logos já alinhados entre si:

- `conecta-parceiros-branco.png` — a tira como a KA mandou (aparada na bbox),
  **2388 × 314 px**, proporção **7,605**.
- `conecta-parceiros-navy.png` e `-turquesa.png` — o mesmo desenho com o **alfa
  repintado** (a tira é monocromática, então repintar preserva o traçado).

⚠️ **Dimensionar pela LARGURA, nunca pela altura.** Numa proporção de 7,6:1 uma
altura "normal" (60 px num card de 1080) deixa cada logo com ~150 px de largura
— ilegível. O card usa `largura = 1080 × escala × 0,70`, o que dá ~99 px de
altura no Feed. Conferido no PNG exportado a 2160 × 2700.

⚠️ Os três logos vêm **colados num arquivo só** de propósito: o espaçamento
entre eles é parte da arte. Não separar em três imagens.
