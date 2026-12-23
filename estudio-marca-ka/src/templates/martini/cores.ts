// ============================================================================
// LUCAS MARTINI — Proteção & Sucessão (dez/2026)
//
// Paleta e tokens tirados do material oficial do cliente: a página "LOGO CORES"
// do manual (as três cores da marca) e os 9 cards do carrossel MARTINI_01 (os
// tons que aparecem de fato na arte).
//
// O sistema é SÓBRIO: fundo escuro — verde-musgo ou marrom quente —, foto com
// véu por cima, título em serifada maiúscula bem espaçada, corpo leve e o
// DOURADO só como acento (aspas, réguas, número, logo). Dourado nunca é fundo.
// ============================================================================

// --- As três cores oficiais do manual ---
export const COR_VERDE = '#4A534E' // verde-musgo da marca
export const COR_CINZA = '#8E8E8E'
export const COR_PRETO = '#000000'

// --- Tons medidos nos cards reais (a arte usa versões mais escuras) ---
export const COR_VERDE_FUNDO = '#37433B' // fundo/véu verde dos cards
export const COR_VERDE_FAIXA = '#4A5C50' // faixa de destaque (card "Mais do que…")
export const COR_MARROM = '#211B13' // véu quente sobre foto (quase preto)
export const COR_CREME = '#E6D9BC' // pílula do CTA
export const COR_BRANCO_QUENTE = '#F4EEE7' // texto sobre fundo escuro
export const COR_BRANCO = '#FFFFFF'

// --- Dourado: o acento da marca (vem do escudo) ---
export const COR_DOURADO = '#C9A86A'
export const COR_DOURADO_CLARO = '#EED394'
export const GRADIENTE_DOURADO =
  'linear-gradient(135deg, #B9924F 0%, #EED394 45%, #C9A86A 100%)'

/** Amostras para o card da marca no painel interno. */
export const PALETA_MARTINI = [
  COR_VERDE,
  COR_VERDE_FUNDO,
  COR_MARROM,
  COR_DOURADO,
  COR_DOURADO_CLARO,
  COR_CREME,
  COR_CINZA,
  COR_PRETO,
]

export interface FundoMartini {
  valor: string
  rotulo: string
  hex: string
  /** true quando o texto por cima precisa ser claro. */
  escuro: boolean
}

// Fundos oferecidos no editor. Só os da marca — nada de cor livre, para os
// cards do Lucas saírem sempre com a mesma cara.
export const FUNDOS_MARTINI: FundoMartini[] = [
  { valor: 'verde', rotulo: 'Verde-musgo', hex: COR_VERDE_FUNDO, escuro: true },
  { valor: 'marrom', rotulo: 'Marrom escuro', hex: COR_MARROM, escuro: true },
  { valor: 'verdeClaro', rotulo: 'Verde da marca', hex: COR_VERDE, escuro: true },
  { valor: 'preto', rotulo: 'Preto', hex: COR_PRETO, escuro: true },
  { valor: 'creme', rotulo: 'Creme', hex: COR_CREME, escuro: false },
]

export function fundoDe(valor: string): FundoMartini {
  return FUNDOS_MARTINI.find((f) => f.valor === valor) ?? FUNDOS_MARTINI[0]
}

export function ehFundoEscuro(valor: string): boolean {
  return fundoDe(valor).escuro
}

/** Cor do título conforme o fundo. */
export function corTitulo(fundo: string): string {
  return ehFundoEscuro(fundo) ? COR_BRANCO_QUENTE : COR_MARROM
}

/** Cor do texto de apoio conforme o fundo (um tom abaixo do título). */
export function corApoio(fundo: string): string {
  return ehFundoEscuro(fundo) ? 'rgba(244, 238, 231, 0.88)' : 'rgba(33, 27, 19, 0.82)'
}

// Cores que a KA pode escolher à mão para UM texto (o "Automático" vem antes).
export const CORES_MARTINI: { valor: string; rotulo: string; hex: string }[] = [
  { valor: 'branco', rotulo: 'Branco quente', hex: COR_BRANCO_QUENTE },
  { valor: 'dourado', rotulo: 'Dourado', hex: COR_DOURADO },
  { valor: 'douradoClaro', rotulo: 'Dourado claro', hex: COR_DOURADO_CLARO },
  { valor: 'creme', rotulo: 'Creme', hex: COR_CREME },
  { valor: 'cinza', rotulo: 'Cinza', hex: COR_CINZA },
  { valor: 'verde', rotulo: 'Verde-musgo', hex: COR_VERDE },
  { valor: 'marrom', rotulo: 'Marrom escuro', hex: COR_MARROM },
  { valor: 'preto', rotulo: 'Preto', hex: COR_PRETO },
]

/** Hex de uma cor escolhida à mão; `undefined` quando é "Automático". */
export function corEscolhida(valor: unknown): string | undefined {
  const v = String(valor ?? 'auto')
  if (!v || v === 'auto') return undefined
  return CORES_MARTINI.find((c) => c.valor === v)?.hex
}

// --- Logotipos (PNG com fundo transparente, recortados do manual) ---
export const LOGO_HORIZONTAL = '/clientes/martini/martini-horizontal.png'
export const LOGO_EMPILHADO = '/clientes/martini/martini-empilhado.png'

/* PRATA — a versão metálica clara, do próprio designer. É a oficial para
   fundo escuro (o manual chama de "versão clara"). */
export const LOGO_HORIZONTAL_PRATA = '/clientes/martini/martini-horizontal-prata.png'
export const LOGO_EMPILHADO_PRATA = '/clientes/martini/martini-empilhado-prata.png'

/* Versões CHAPADAS, branca e preta. A preta e a branca do deitado saem
   repintando o ALFA do arquivo dourado — o desenho mora no canal alfa, então
   o traçado, os acentos e as bordas são os do original. Foi preciso: os
   arquivos monocromáticos que o designer entregou vieram com uma PLACA
   BRANCA OPACA atrás de "PROTEÇÃO & SUCESSÃO" (ver o cabeçalho do script em
   docs/). O empilhado preto (11) veio limpo e é o arquivo oficial. */
export const LOGO_HORIZONTAL_BRANCO = '/clientes/martini/martini-horizontal-branco.png'
export const LOGO_HORIZONTAL_PRETO = '/clientes/martini/martini-horizontal-preto.png'
export const LOGO_EMPILHADO_BRANCO = '/clientes/martini/martini-empilhado-branco.png'
export const LOGO_EMPILHADO_PRETO = '/clientes/martini/martini-empilhado-preto.png'

/** Cores em que o logo pode sair. 'dourado' é a versão oficial da marca. */
export type CorLogoMartini = 'dourado' | 'prata' | 'branco' | 'preto'

/** O arquivo do lockup na cor escolhida (deitado = rodapé, empilhado = CTA). */
export function arquivoLogo(cor: string, empilhado = false): string {
  if (empilhado) {
    if (cor === 'prata') return LOGO_EMPILHADO_PRATA
    if (cor === 'branco') return LOGO_EMPILHADO_BRANCO
    if (cor === 'preto') return LOGO_EMPILHADO_PRETO
    return LOGO_EMPILHADO
  }
  if (cor === 'prata') return LOGO_HORIZONTAL_PRATA
  if (cor === 'branco') return LOGO_HORIZONTAL_BRANCO
  if (cor === 'preto') return LOGO_HORIZONTAL_PRETO
  return LOGO_HORIZONTAL
}
export const LOGO_ESCUDO = '/clientes/martini/martini-escudo.png'
