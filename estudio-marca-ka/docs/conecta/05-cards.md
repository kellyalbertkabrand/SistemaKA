# Conecta — Cards / Templates

> Os 11 templates do Conecta, **na ordem em que aparecem na galeria**. Definição dos campos: `src/templates/registry.ts`
> (ids `conecta-*`). Render (desenho): `src/templates/conecta/ConectaCards.tsx`.
> Estilos/medidas: `src/templates/conecta/conecta.css`.
>
> Todos aceitam os 4 formatos e têm, por texto, os controles de **tamanho** e
> **cor** (ver [`04-formatos-e-controles.md`](04-formatos-e-controles.md)).
> Fundo padrão `navy`, salvo indicação.

> **Ordem da galeria (dez/2026, a pedido da KA):** o **Encontro 1:1** abre, e o
> **Card de Feedback** vem logo depois para encabeçar a 2ª fila (a galeria tem
> 3 colunas e dois cartões fixos antes — "Montar carrossel" e "Baixar o
> logotipo"). ⚠️ O antigo `conecta-conteudo` ("Conteúdo (slide interno)",
> tag SINAL 01) **saiu do estúdio** — o componente continua em
> `ConectaCards.tsx`, só não está mais no `registry.ts`.

> **Assinatura dos cards de imagem** (`camposAssinaturaConecta`): `assinatura`
> escolhe entre **só o C**, a **faixa Conecta + ACIGRA + Empreender** e **sem
> assinatura**; `assin_cor` (branco / turquesa / navy), `assin_lado`, `assin_op`
> (opacidade) e `assin_tam`. Sobre foto a assinatura leva sempre um contorno —
> sombra escura nas claras, **halo claro na navy** —, senão some no trecho da
> imagem com a mesma luz que ela. O `veu` escurece só o rodapé.

---
## 1. `conecta-1a1` — Encontro 1:1
Foto em destaque com o selo **"CONECTA 1:1"** no **canto superior esquerdo**
(caixa navy, texto branco) e, no rodapé, os **dois participantes** (nome em
CAIXA ALTA + empresa embaixo, menor e sem negrito), um centralizado em cada
metade. Réplica do post real do Instagram.
- **Campos:** `foto`* (aceita vídeo), `nome_esq`, `empresa_esq`, `nome_dir`,
  `empresa_dir`, `badge` (selo, padrão "CONECTA 1:1"), `pos` (slider **Subir
  nomes e botão** 0–700px), `cor_logo`, `cor_fundo`.
- **Controles por participante:** tamanho e cor de "participante esquerda" e
  "participante direita" (`pessoaEsq`, `pessoaDir`).
- Detalhe: foto ocupa o card inteiro; véu escuro só na base p/ leitura dos nomes.

## 2. `conecta-feedback` — Card de Feedback
Prova social: logo, tag e **box branco** com avatar (inicial do nome, cor
automática), nome, subtítulo, **estrelas** e o **depoimento real**. Navy ou Warm.
- **Campos:** `rotulo` (tag, "DEPOIMENTO"), `nome`*, `subtitulo` ("Nucleada
  Conecta"), avatar/estrelas e depoimento (demais campos do template), `cor_fundo`.

## 3. `conecta-capa` — Capa
Abertura editorial de carrossel: logo centralizado, tag, **título** leve com a
palavra-chave em turquesa, linha e subtítulo.
- **Campos:** `tag`, `titulo`*, `subtitulo`, `deslize` (rodapé, ex.: "Deslize →"),
  `cor_logo`, `cor_fundo`.
- Padrões: título `Conexões com "propósito"`; subtítulo "O núcleo de negócios da
  ACIGRA em Gravataí."

## 4. `conecta-imagem` — Imagem ou vídeo (tela cheia)
A mídia **é** o card: foto ou vídeo ocupando tudo, sem texto e sem moldura. No
rodapé entra só a **assinatura** (ver abaixo). É o card de abrir carrossel e o
de publicação solta.
- **Campos:** `foto`* (aceita vídeo), `assinatura`, `assin_cor`, `assin_lado`,
  `assin_op`, `assin_tam`, `veu`.
- **Não tem `cor_fundo`** de propósito: a imagem é o fundo (como o
  `shapes-imagem` e a `grazi-capa`).

## 5. `conecta-parceiros` — Publicação com os parceiros
O mesmo card de imagem, nascendo com a **faixa oficial dos três logos**
(Conecta · ACIGRA · Empreender) no rodapé. É o institucional do núcleo.
- **Campos:** iguais aos do `conecta-imagem`; só muda o padrão de `assinatura`.
- Os dois dividem o mesmo render (`ConectaImagemCard`), então qualquer um pode
  virar o outro trocando a assinatura.

## 6. `conecta-foto` — Card com foto (evento)
**Foto full-bleed** com overlay (Navy) ou **emoldurada** (Warm). Logo, tag,
título leve e **data/local**. Serve Reunião Quinzenal e Palestra (use o
sobretítulo "Convidados especiais").
- **Campos:** `foto`* (aceita **vídeo**; Posição/Zoom p/ enquadrar), `tag`
  ("REUNIÃO QUINZENAL"), `sobre` (sobretítulo opcional), `titulo`*, `apoio`
  (Data — Hora · Local), `cor_logo`, `cor_fundo`.

## 7. `conecta-calendario` — Calendário do mês
**Mês** em destaque (peso ultrafino) + **ano** em turquesa, com o **número do
mês gigante** ao fundo. Anuncia os eventos do mês.
- **Campos:** `tag` ("CALENDÁRIO"), `mes`*, `ano`, `rodape` ("Eventos do mês →"),
  `numero` (nº do mês no fundo, ex.: 04), `cor_logo`, `cor_fundo`.

## 8. `conecta-lista` — Lista (valores / objetivos)
Tag + título + **lista editorial**. Cada linha `Rótulo: descrição` destaca o
**rótulo em turquesa**. Ex.: VALORES, OBJETIVOS.
- **Campos:** `tag` ("O NÚCLEO"), `titulo`, `itens`* (um por linha, formato
  "Rótulo: descrição"), `cor_logo`, `cor_fundo`.

## 9. `conecta-educativo` — Conteúdo educativo
Capa de conteúdo: **aspas decorativas**, tag, título leve com keyword, texto de
apoio e "Deslize →".
- **Campos:** `tag` ("DICA CONECTA"), `titulo`*, `texto`, `deslize`, `cor_logo`,
  `cor_fundo`.

## 10. `conecta-frase` — Frase de virada
Slide de impacto: aspas decorativas e uma **frase centralizada** em peso leve,
com a palavra-chave em turquesa. Sem logo grande.
- **Campos:** `frase`*, `cor_logo`, `cor_fundo`.

## 11. `conecta-cta` — CTA (fechamento)
Fechamento do carrossel: **logo grande**, tag, frase conceitual e a linha de
**exclusividade** ("As vagas abrem duas vezes por ano."). **Fundo radial (cta).**
- **Campos:** `tag` ("NÚCLEO DE NEGÓCIOS ACIGRA"), `frase`*, `exclusivo`,
  `cor_logo`, `cor_fundo` (padrão `cta`).

---

\* = campo obrigatório.

## Onde criar
Estúdio → cliente **Conecta** → escolher o card (peça única) ou **Montar
carrossel** (até 10 slides, misturando os templates acima). Rota pública da
marca: **`/ver/conecta`**.
