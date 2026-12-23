// ============================================================================
// Catálogo de LOGOTIPOS por marca — para o cliente baixar o logo dele.
//
// A KA pediu (dez/2026): "em todos os estúdios de marca, dá uma opção da
// pessoa poder baixar o logotipo — PNG com fundo transparente, nas cores que
// a marca pode ser exportada, e também PDF".
//
// Como funciona a troca de cor: TODOS os arquivos listados em `fonte` são de
// UMA COR SÓ (conferido pixel a pixel — ver a tabela no commit). Num logo
// assim, o desenho está no canal ALFA, não na tinta: repintar o alfa com
// outra cor preserva o traçado exato, inclusive o antisserrilhado das bordas.
// Por isso a fonte é sempre a versão PRETA/escura, que é a mais nítida.
//
// ⚠️ Logo de MAIS DE UMA COR não entra em `fonte` — repintá-lo achataria o
// desenho numa cor só. É o caso do lockup dourado do Martini (tem variação de
// tom) e do símbolo do Conecta: esses entram como `original`, para baixar
// exatamente como o designer entregou.
// ============================================================================

import { COR_CARAMELO, COR_MARINHO, COR_PAPEL as KA_PAPEL } from './ka/cores'
import {
  COR_DOURADO,
  COR_VERDE,
  COR_BRANCO as M_BRANCO,
  COR_PRETO as M_PRETO,
  COR_CREME as M_CREME,
} from './martini/cores'
import {
  COR_CAFE,
  COR_CREME as F_CREME,
  COR_MADEIRA,
  COR_PAPEL as F_PAPEL,
  COR_PRETO as F_PRETO,
} from './forma/cores'
import { COR_NAVY, COR_TURQUESA, COR_BRANCO as C_BRANCO, COR_WARM } from './conecta/cores'

/** Uma versão do logo (lockup, empilhado, símbolo…). */
export interface VersaoLogo {
  id: string
  rotulo: string
  /** PNG de UMA cor só, base para repintar. Ausente = só o original. */
  fonte?: string
  /** O arquivo oficial como o designer entregou (quando difere da fonte). */
  original?: string
  /** SVG oficial — vetor de verdade, escala sem perder nada. */
  vetor?: string
  /** Proporção aproximada (larg/alt), só para a miniatura não "pular". */
  proporcao: number
  /**
   * Pedaço do SVG, em unidades do viewBox: [x, y, largura, altura].
   *
   * ⚠️ Os arquivos oficiais da Shapes são PRANCHAS, não logos soltos: o
   * `logo-lockup-horizontal.svg` traz os três lockups (shapes · shapes
   * STUDIO · shapes DESIGN) lado a lado na mesma moldura, e o
   * `simbolos-concha.svg` traz as três conchas. Sem recorte, o download
   * sairia com os três juntos numa tira — foi o que aconteceu no 1º teste.
   * As caixas abaixo foram MEDIDAS rasterizando cada prancha e achando os
   * blocos separados por espaço vazio.
   */
  recorte?: [number, number, number, number]
}

export interface CorLogo {
  valor: string
  rotulo: string
  hex: string
}

export interface LogosMarca {
  /** Nome do arquivo baixado: `<prefixo>-<versao>-<cor>.png`. */
  prefixo: string
  /** Título do cartão e da tela ("Baixar o logotipo do Conecta"). */
  rotulo: string
  /**
   * Arquivo mostrado na miniatura do cartão, sobre o fundo BRANCO. Sem ele,
   * cai na 1ª versão do catálogo — que nem sempre é a que lê melhor no branco.
   */
  capa?: string
  versoes: VersaoLogo[]
  cores: CorLogo[]
}

const S = '/clientes/shapes'
const K = '/clientes/ka'
const M = '/clientes/martini'
const F = '/clientes/forma'
const C = '/clientes/conecta'

export const LOGOS: Record<string, LogosMarca> = {
  // --- Shapes: tem os VETORES oficiais (.svg), então a saída é vetor de
  // verdade. Os fills do SVG são quase-pretos (#1d1d1b/#000), de uma cor só —
  // dá para repintar trocando o fill, mantendo o traçado original.
  shapes: {
    rotulo: 'Baixar o logotipo da Shapes',
    // O .svg oficial é uma PRANCHA com 3 lockups; a capa mostra só o 1º.
    capa: `${S}/capa-logo.svg`,
    prefixo: 'shapes',
    versoes: [
      // Lockup horizontal — as 3 marcas da prancha
      { id: 'horizontal', rotulo: 'Horizontal · shapes', vetor: `${S}/elementos/logo-lockup-horizontal.svg`, recorte: [193.7, 330.4, 744.3, 197.8], proporcao: 3.76 },
      { id: 'horizontal-studio', rotulo: 'Horizontal · shapes STUDIO', vetor: `${S}/elementos/logo-lockup-horizontal.svg`, recorte: [1066.6, 330.4, 744.3, 244.7], proporcao: 3.04 },
      { id: 'horizontal-design', rotulo: 'Horizontal · shapes DESIGN', vetor: `${S}/elementos/logo-lockup-horizontal.svg`, recorte: [1941.4, 330.4, 746.4, 244.7], proporcao: 3.05 },
      // Lockup vertical
      { id: 'vertical', rotulo: 'Vertical · shapes', vetor: `${S}/elementos/logo-lockup-vertical.svg`, recorte: [491.5, 214.1, 507.8, 428.3], proporcao: 1.19 },
      { id: 'vertical-studio', rotulo: 'Vertical · shapes STUDIO', vetor: `${S}/elementos/logo-lockup-vertical.svg`, recorte: [1160.4, 214.1, 509.8, 475.2], proporcao: 1.07 },
      { id: 'vertical-design', rotulo: 'Vertical · shapes DESIGN', vetor: `${S}/elementos/logo-lockup-vertical.svg`, recorte: [1829.3, 214.1, 509.8, 475.2], proporcao: 1.07 },
      // Empilhado ("sha/pes")
      { id: 'empilhado', rotulo: 'Empilhado · shapes', vetor: `${S}/elementos/logo-empilhado.svg`, recorte: [420.1, 122.4, 416.0, 599.6], proporcao: 0.69 },
      { id: 'empilhado-studio', rotulo: 'Empilhado · shapes STUDIO', vetor: `${S}/elementos/logo-empilhado.svg`, recorte: [1211.4, 122.4, 418.1, 666.9], proporcao: 0.63 },
      { id: 'empilhado-design', rotulo: 'Empilhado · shapes DESIGN', vetor: `${S}/elementos/logo-empilhado.svg`, recorte: [2004.6, 122.4, 416.0, 666.9], proporcao: 0.62 },
      // Os 3 símbolos da concha
      { id: 'concha-1', rotulo: 'Símbolo · concha 1', vetor: `${S}/elementos/simbolos-concha.svg`, recorte: [185.6, 189.7, 599.6, 528.2], proporcao: 1.14 },
      { id: 'concha-2', rotulo: 'Símbolo · concha 2', vetor: `${S}/elementos/simbolos-concha.svg`, recorte: [1029.9, 206.0, 762.7, 495.6], proporcao: 1.54 },
      { id: 'concha-3', rotulo: 'Símbolo · concha 3', vetor: `${S}/elementos/simbolos-concha.svg`, recorte: [1959.8, 197.8, 754.5, 511.9], proporcao: 1.47 },
      // Taglines
      { id: 'tagline', rotulo: 'Tagline · objetos com alma', vetor: `${S}/elementos/tagline.svg`, recorte: [340.6, 273.3, 2202.5, 102.0], proporcao: 21.6 },
      { id: 'tagline-ffe', rotulo: 'Tagline · forma | função | emoção', vetor: `${S}/elementos/tagline.svg`, recorte: [687.2, 499.6, 1470.3, 97.9], proporcao: 15.0 },
    ],
    cores: [
      { valor: 'laranja', rotulo: 'Laranja', hex: '#FF7829' },
      { valor: 'preto', rotulo: 'Preto', hex: '#010101' },
      { valor: 'branco', rotulo: 'Branco', hex: '#FFFFFF' },
    ],
  },

  ka: {
    rotulo: 'Baixar o logotipo da KA',
    prefixo: 'ka',
    versoes: [
      { id: 'completo', rotulo: 'Logotipo completo', fonte: '/logo-ka.png', proporcao: 1737 / 439 },
      { id: 'monograma', rotulo: 'Monograma KA', fonte: `${K}/ka-preto.png`, proporcao: 953 / 668 },
    ],
    cores: [
      { valor: 'preto', rotulo: 'Preto', hex: '#000000' },
      { valor: 'marinho', rotulo: 'Marinho', hex: COR_MARINHO },
      { valor: 'caramelo', rotulo: 'Caramelo', hex: COR_CARAMELO },
      { valor: 'papel', rotulo: 'Papel', hex: KA_PAPEL },
      { valor: 'branco', rotulo: 'Branco', hex: '#FFFFFF' },
    ],
  },

  // --- Martini: os 12 arquivos oficiais que o designer entregou (dez/2026).
  // São 3 lockups × 3 acabamentos. O DOURADO e o PRATA são metálicos (degradê),
  // então saem como vieram; a cor só se troca a partir da versão chapada.
  martini: {
    rotulo: 'Baixar o logotipo do Lucas Martini',
    prefixo: 'martini',
    versoes: [
      {
        id: 'horizontal',
        rotulo: 'Horizontal (escudo + nome)',
        fonte: `${M}/martini-horizontal-preto.png`,
        original: `${M}/martini-horizontal.png`,
        proporcao: 1200 / 412,
      },
      {
        id: 'horizontal-escudo-cheio',
        rotulo: 'Horizontal · escudo preenchido',
        original: `${M}/martini-horizontal-escuro.png`,
        proporcao: 1200 / 412,
      },
      {
        id: 'horizontal-prata',
        rotulo: 'Horizontal · prata',
        original: `${M}/martini-horizontal-prata.png`,
        proporcao: 1200 / 401,
      },
      {
        id: 'empilhado',
        rotulo: 'Empilhado (escudo sobre o nome)',
        fonte: `${M}/martini-empilhado-preto.png`,
        original: `${M}/martini-empilhado.png`,
        proporcao: 1200 / 484,
      },
      {
        id: 'empilhado-escudo-cheio',
        rotulo: 'Empilhado · escudo preenchido',
        original: `${M}/martini-empilhado-escuro.png`,
        proporcao: 1200 / 483,
      },
      {
        id: 'empilhado-prata',
        rotulo: 'Empilhado · prata',
        original: `${M}/martini-empilhado-prata.png`,
        proporcao: 1200 / 446,
      },
      {
        id: 'escudo',
        rotulo: 'Escudo (símbolo)',
        fonte: `${M}/martini-escudo-preto.png`,
        original: `${M}/martini-escudo.png`,
        proporcao: 809 / 824,
      },
      {
        id: 'escudo-cheio',
        rotulo: 'Escudo preenchido',
        original: `${M}/martini-escudo-escuro.png`,
        proporcao: 944 / 961,
      },
      {
        id: 'escudo-prata',
        rotulo: 'Escudo · prata',
        original: `${M}/martini-escudo-prata.png`,
        proporcao: 719 / 749,
      },
    ],
    cores: [
      { valor: 'dourado', rotulo: 'Dourado', hex: COR_DOURADO },
      { valor: 'verde', rotulo: 'Verde da marca', hex: COR_VERDE },
      { valor: 'creme', rotulo: 'Creme', hex: M_CREME },
      { valor: 'preto', rotulo: 'Preto', hex: M_PRETO },
      { valor: 'branco', rotulo: 'Branco', hex: M_BRANCO },
    ],
  },

  forma: {
    rotulo: 'Baixar o logotipo da Forma',
    prefixo: 'forma',
    versoes: [
      {
        id: 'horizontal',
        rotulo: 'Horizontal',
        fonte: `${F}/forma-horizontal-preto.png`,
        proporcao: 1610 / 448,
      },
      {
        id: 'empilhado',
        rotulo: 'Empilhado',
        fonte: `${F}/forma-empilhado-preto.png`,
        proporcao: 1201 / 912,
      },
      {
        id: 'monograma',
        rotulo: 'Monograma F (vazado)',
        fonte: `${F}/forma-monograma-preto.png`,
        proporcao: 327 / 446,
      },
      {
        id: 'monograma-solido',
        rotulo: 'Monograma F (sólido)',
        fonte: `${F}/forma-monograma-solido-preto.png`,
        proporcao: 322 / 442,
      },
    ],
    cores: [
      { valor: 'preto', rotulo: 'Preto', hex: F_PRETO },
      { valor: 'creme', rotulo: 'Off-white', hex: F_CREME },
      { valor: 'madeira', rotulo: 'Madeira', hex: COR_MADEIRA },
      { valor: 'cafe', rotulo: 'Café', hex: COR_CAFE },
      { valor: 'papel', rotulo: 'Papel', hex: F_PAPEL },
      { valor: 'branco', rotulo: 'Branco', hex: '#FFFFFF' },
    ],
  },

  conecta: {
    rotulo: 'Baixar o logotipo do Conecta',
    capa: `${C}/conecta-simbolo.png`,
    prefixo: 'conecta',
    versoes: [
      {
        id: 'wordmark',
        rotulo: 'Wordmark',
        fonte: `${C}/conecta-wordmark-marinho.png`,
        original: `${C}/conecta-wordmark.png`,
        proporcao: 2517 / 420,
      },
      {
        id: 'simbolo',
        rotulo: 'Símbolo',
        fonte: `${C}/conecta-simbolo-marinho.png`,
        original: `${C}/conecta-simbolo.png`,
        proporcao: 1827 / 1859,
      },
    ],
    cores: [
      { valor: 'turquesa', rotulo: 'Turquesa', hex: COR_TURQUESA },
      { valor: 'marinho', rotulo: 'Marinho', hex: COR_NAVY },
      { valor: 'warm', rotulo: 'Warm', hex: COR_WARM },
      { valor: 'branco', rotulo: 'Branco', hex: C_BRANCO },
    ],
  },
}

/** Tamanhos oferecidos para o PNG (largura em pixels). */
export const TAMANHOS_LOGO = [
  { valor: 1000, rotulo: '1000 px — redes sociais' },
  { valor: 2000, rotulo: '2000 px — apresentações' },
  { valor: 4000, rotulo: '4000 px — impressão' },
]

export function logosDaMarca(slug: string): LogosMarca | null {
  return LOGOS[slug] ?? null
}
