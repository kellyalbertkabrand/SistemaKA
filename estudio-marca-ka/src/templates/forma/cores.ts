// ============================================================================
// FORMA · Ambientes Personalizados (dez/2026)
//
// Marca de móveis planejados e personalizados de ALTO PADRÃO, liderada por
// Flávia Muccelin. Arquétipos Governante + Cuidador. Assinatura oficial:
// "Excelência que se vê. Cuidado que se sente."
//
// ⚠️ De onde vieram estes valores: a Base Estratégica da marca (método Marca
// com Essência©) é só estratégia — NÃO traz cores nem fontes. Então a paleta
// foi MEDIDA pixel a pixel no carrossel oficial FORMA_CARROSSEL_03_PORTFOLIO,
// que é a arte aprovada. Se um dia aparecer um manual de identidade com os
// hex fechados, é aqui que se troca.
//
// O sistema é SÓBRIO, como a voz da marca ("sofisticado sem ostentação"):
// papel creme ou foto com véu quente, título em serifada de alto contraste,
// uma régua fina como respiro, corpo leve e MUITO espaço. Não há cor de
// acento gritante — o luxo está no vazio e no acabamento.
// ============================================================================

// --- Os papéis (fundos claros) ---
export const COR_PAPEL = '#EFEBDE' // creme dos cards (medido em p2/p4)
export const COR_PAPEL_CLARO = '#F4F1E8'
export const COR_CREME = '#F5F1E5' // off-white OFICIAL (medido no PNG do logo)

// --- Os quentes (fundos escuros) ---
export const COR_MADEIRA = '#5E4433' // marrom do fundo degradê (p10)
export const COR_MADEIRA_CLARA = '#836E53' // o claro do mesmo degradê
export const COR_CAFE = '#30231A' // marrom profundo / véu sobre foto
export const COR_TAUPE = '#8A7B6A' // cinza quente de apoio

// --- Tinta ---
export const COR_TINTA = '#1A1816' // preto quente dos títulos (medido na arte)
export const COR_PRETO = '#000000' // o preto OFICIAL do logotipo
export const COR_BRANCO = '#FFFFFF'

/** O degradê quente do card "PERSONALIZAÇÃO" do carrossel. */
export const GRADIENTE_MADEIRA =
  'linear-gradient(135deg, #4C3526 0%, #5E4433 42%, #836E53 100%)'

/** Amostras para o card da marca no painel interno. */
export const PALETA_FORMA = [
  COR_PAPEL,
  COR_CREME,
  COR_TAUPE,
  COR_MADEIRA_CLARA,
  COR_MADEIRA,
  COR_CAFE,
  COR_TINTA,
]

export interface FundoForma {
  valor: string
  rotulo: string
  /** O que vai em `background` (cor chapada OU degradê). */
  css: string
  /** Cor sólida equivalente — serve de véu sobre a foto e de amostra. */
  hex: string
  /** true quando o texto por cima precisa ser claro. */
  escuro: boolean
}

// Fundos oferecidos no editor: só os da arte aprovada. Nada de cor livre —
// é o que mantém todo card da Forma com a mesma cara.
export const FUNDOS_FORMA: FundoForma[] = [
  { valor: 'papel', rotulo: 'Papel creme', css: COR_PAPEL, hex: COR_PAPEL, escuro: false },
  { valor: 'papelClaro', rotulo: 'Papel claro', css: COR_PAPEL_CLARO, hex: COR_PAPEL_CLARO, escuro: false },
  { valor: 'madeira', rotulo: 'Madeira (degradê)', css: GRADIENTE_MADEIRA, hex: COR_MADEIRA, escuro: true },
  { valor: 'cafe', rotulo: 'Marrom profundo', css: COR_CAFE, hex: COR_CAFE, escuro: true },
  { valor: 'taupe', rotulo: 'Taupe', css: COR_TAUPE, hex: COR_TAUPE, escuro: true },
]

export function fundoDe(valor: string): FundoForma {
  return FUNDOS_FORMA.find((f) => f.valor === valor) ?? FUNDOS_FORMA[0]
}

export function ehFundoEscuro(valor: string): boolean {
  return fundoDe(valor).escuro
}

/** Cor do título conforme o fundo. */
export function corTitulo(fundo: string): string {
  return ehFundoEscuro(fundo) ? COR_CREME : COR_TINTA
}

/** Cor do texto de apoio (um tom abaixo do título). */
export function corApoio(fundo: string): string {
  return ehFundoEscuro(fundo) ? 'rgba(242, 238, 225, 0.86)' : 'rgba(26, 24, 22, 0.80)'
}

/** Cor da régua fina — o único "ornamento" da marca. */
export function corRegua(fundo: string): string {
  return ehFundoEscuro(fundo) ? 'rgba(242, 238, 225, 0.70)' : 'rgba(26, 24, 22, 0.62)'
}

// Cores que a KA pode fixar à mão para UM texto ("Automático" vem antes).
export const CORES_FORMA: { valor: string; rotulo: string; hex: string }[] = [
  { valor: 'creme', rotulo: 'Creme', hex: COR_CREME },
  { valor: 'papel', rotulo: 'Papel', hex: COR_PAPEL },
  { valor: 'branco', rotulo: 'Branco', hex: COR_BRANCO },
  { valor: 'taupe', rotulo: 'Taupe', hex: COR_TAUPE },
  { valor: 'madeira', rotulo: 'Madeira', hex: COR_MADEIRA },
  { valor: 'cafe', rotulo: 'Marrom profundo', hex: COR_CAFE },
  { valor: 'tinta', rotulo: 'Preto quente', hex: COR_TINTA },
]

/** Hex de uma cor fixada à mão; `undefined` quando é "Automático". */
export function corEscolhida(valor: unknown): string | undefined {
  const v = String(valor ?? 'auto')
  if (!v || v === 'auto') return undefined
  return CORES_FORMA.find((c) => c.valor === v)?.hex
}

// ============================================================================
// MARCA — arquivos OFICIAIS que a KA mandou (pasta do Drive da Forma).
//
// São PNG com fundo transparente, vindos do designer. O que fiz aqui foi só
// recortar a folga em volta e repintar o canal alfa para gerar o par de cor
// que faltava — o desenho é o do arquivo oficial, intacto.
//
// ⚠️ DUAS VERSÕES DO "F", e as duas são oficiais:
//   • VAZADO (linha) — é o F do carrossel e dos lockups. Elegante, mas some
//     sobre foto e em tamanho pequeno.
//   • SÓLIDO (preenchido) — vem do lockup horizontal off-white do Drive, que
//     o designer desenhou assim de propósito: sobre fundo escuro o traço fino
//     desaparece. É a escolha certa quando o card tem foto.
// ============================================================================
export const EMPILHADO_PRETO = '/clientes/forma/forma-empilhado-preto.png'
export const EMPILHADO_CLARO = '/clientes/forma/forma-empilhado-claro.png'
export const HORIZONTAL_PRETO = '/clientes/forma/forma-horizontal-preto.png'
export const HORIZONTAL_CLARO = '/clientes/forma/forma-horizontal-claro.png'
export const MONOGRAMA_PRETO = '/clientes/forma/forma-monograma-preto.png'
export const MONOGRAMA_CLARO = '/clientes/forma/forma-monograma-claro.png'
export const MONOGRAMA_SOLIDO_PRETO = '/clientes/forma/forma-monograma-solido-preto.png'
export const MONOGRAMA_SOLIDO_CLARO = '/clientes/forma/forma-monograma-solido-claro.png'

/** Cores em que a marca pode sair. 'auto' segue o fundo do card. */
export type CorMarcaForma = 'auto' | 'claro' | 'preto'

/** true quando a marca deve sair CLARA (off-white) neste card. */
export function marcaClara(cor: string, fundoEscuro: boolean): boolean {
  if (cor === 'claro') return true
  if (cor === 'preto') return false
  return fundoEscuro
}

/** O monograma na cor e no traço pedidos. */
export function arquivoMonograma(cor: string, fundoEscuro: boolean, solido = false): string {
  const claro = marcaClara(cor, fundoEscuro)
  if (solido) return claro ? MONOGRAMA_SOLIDO_CLARO : MONOGRAMA_SOLIDO_PRETO
  return claro ? MONOGRAMA_CLARO : MONOGRAMA_PRETO
}

/** O lockup completo: empilhado (padrão) ou deitado. */
export function arquivoLockup(cor: string, fundoEscuro: boolean, deitado = false): string {
  const claro = marcaClara(cor, fundoEscuro)
  if (deitado) return claro ? HORIZONTAL_CLARO : HORIZONTAL_PRETO
  return claro ? EMPILHADO_CLARO : EMPILHADO_PRETO
}

/** A cor do texto do rodapé, acompanhando a marca escolhida. */
export function corRodape(cor: string, fundoEscuro: boolean): string {
  return marcaClara(cor, fundoEscuro) ? 'rgba(245, 241, 229, 0.88)' : 'rgba(26, 24, 22, 0.78)'
}
