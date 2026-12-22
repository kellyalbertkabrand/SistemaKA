/**
 * Que aparelho está usando o estúdio — e, por consequência, para ONDE um
 * arquivo baixado deve ir.
 *
 * A KA pediu (dez/2026): "o estúdio tem que identificar se a pessoa está no
 * iOS, no Android, num Windows ou num MacBook, porque quando é celular tem
 * que salvar no rolo da câmera — o card e o logotipo".
 *
 * ⚠️ O navegador NÃO consegue escrever no rolo da câmera sozinho: não existe
 * API para isso, em nenhum sistema. O caminho que existe é a FOLHA DE
 * COMPARTILHAR (`navigator.share` com arquivo): no iPhone ela mostra "Salvar
 * Imagem" e a foto vai para o rolo; no Android, "Fotos"/"Galeria". É um toque
 * da pessoa, não zero — e é assim para qualquer site, não é limitação nossa.
 * No computador, o certo é o download normal, que é o que fazemos.
 *
 * ⚠️ `navigator.share` precisa ser chamado DENTRO do gesto (o toque). Se o
 * arquivo levar muito tempo para ficar pronto, o Safari recusa com
 * NotAllowedError — por isso quem gera demora (o painel do logotipo) prepara
 * o arquivo ANTES do clique. Mesma família da regra que já vale no projeto:
 * nada de `a.click()` programático depois de um `await`.
 */

export type Aparelho = 'iphone' | 'ipad' | 'android' | 'mac' | 'windows' | 'outro'

function ua(): string {
  return typeof navigator === 'undefined' ? '' : navigator.userAgent || ''
}

function toques(): number {
  return typeof navigator === 'undefined' ? 0 : navigator.maxTouchPoints || 0
}

/** Qual aparelho é este. */
export function aparelho(): Aparelho {
  const u = ua()
  if (/iPhone|iPod/i.test(u)) return 'iphone'
  // O iPad moderno se apresenta como "Macintosh": o que o entrega é a tela
  // sensível ao toque. Sem isso ele cairia no caminho do computador.
  if (/iPad/i.test(u) || (/Macintosh/i.test(u) && toques() > 1)) return 'ipad'
  if (/Android/i.test(u)) return 'android'
  if (/Macintosh|Mac OS X/i.test(u)) return 'mac'
  if (/Windows/i.test(u)) return 'windows'
  return 'outro'
}

/** Celular ou tablet: é onde o arquivo deve ir para o rolo/galeria. */
export function ehCelular(): boolean {
  const a = aparelho()
  if (a === 'iphone' || a === 'ipad' || a === 'android') return true
  // Qualquer outro sistema de toque (a KA pediu "qualquer outro sistema
  // operacional"): sem mouse de verdade, o download em pasta não ajuda.
  return (
    a === 'outro' && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
  )
}

type NavCompartilha = Navigator & {
  canShare?: (data?: unknown) => boolean
  share?: (data?: unknown) => Promise<void>
}

/** O navegador sabe compartilhar ESTES arquivos? */
export function podeCompartilhar(arquivos: File[]): boolean {
  const nav = navigator as NavCompartilha
  if (!nav.canShare || !nav.share) return false
  try {
    return nav.canShare({ files: arquivos })
  } catch {
    return false
  }
}

/**
 * Abre a folha de compartilhar com os arquivos. Devolve `true` quando a folha
 * abriu (inclusive se a pessoa cancelou — nesse caso ela escolheu não salvar,
 * e cair no download por trás seria baixar algo que ela acabou de recusar).
 */
export async function compartilhar(arquivos: File[], titulo: string): Promise<boolean> {
  const nav = navigator as NavCompartilha
  if (!podeCompartilhar(arquivos)) return false
  try {
    await nav.share!({ files: arquivos, title: titulo })
    return true
  } catch (e) {
    if ((e as Error).name === 'AbortError') return true
    return false
  }
}

/**
 * Como terminou a tentativa de compartilhar:
 *  • 'ok'        — a folha abriu (ou a pessoa cancelou nela);
 *  • 'sem-gesto' — o Safari recusou porque o arquivo demorou e o toque
 *                  "venceu". A saída é pedir UM toque, com o arquivo já
 *                  pronto — não adianta tentar de novo sozinho;
 *  • 'nao'       — este navegador não compartilha arquivo.
 */
export type Tentativa = 'ok' | 'sem-gesto' | 'nao'

export async function compartilharDetalhado(
  arquivos: File[],
  titulo: string,
): Promise<Tentativa> {
  const nav = navigator as NavCompartilha
  if (!podeCompartilhar(arquivos)) return 'nao'
  try {
    await nav.share!({ files: arquivos, title: titulo })
    return 'ok'
  } catch (e) {
    const nome = (e as Error).name
    if (nome === 'AbortError') return 'ok' // a pessoa fechou a folha
    if (nome === 'NotAllowedError' || nome === 'SecurityError') return 'sem-gesto'
    return 'nao'
  }
}

/** Download comum, para computador (ou quando compartilhar não existe). */
export function baixarUrl(url: string, nomeArquivo: string): void {
  const a = document.createElement('a')
  a.download = nomeArquivo
  a.href = url
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/* -------------------------------------------------------------------------
   Os textos dos botões. O estúdio fala a língua do aparelho: no iPhone não
   faz sentido dizer "baixar" (não existe pasta de downloads à vista), e no
   computador não faz sentido dizer "salvar nas Fotos".
   ------------------------------------------------------------------------- */

/** Verbo do botão que salva uma IMAGEM (card, logotipo em PNG). */
export function rotuloSalvarImagem(plural = false): string {
  const n = plural ? 'as imagens' : 'a imagem'
  switch (aparelho()) {
    case 'iphone':
    case 'ipad':
      return `Salvar ${n} nas Fotos`
    case 'android':
      return `Salvar ${n} na galeria`
    default:
      return plural ? 'Baixar as imagens' : 'Baixar a imagem'
  }
}

/** Verbo do botão que salva um arquivo que NÃO é foto (PDF, SVG, .zip). */
export function rotuloSalvarArquivo(oQue: string): string {
  return ehCelular() ? `Salvar ${oQue}` : `Baixar ${oQue}`
}

/** Explica, na língua do aparelho, para onde o arquivo vai. */
export function dicaDeSalvar(): string {
  switch (aparelho()) {
    case 'iphone':
    case 'ipad':
      return 'Abre o menu do iPhone: toque em "Salvar Imagem" e ela vai para o rolo da câmera.'
    case 'android':
      return 'Abre o menu do Android: escolha "Fotos" ou "Galeria" para salvar no rolo da câmera.'
    case 'mac':
      return 'Vai para a pasta Downloads do seu Mac.'
    case 'windows':
      return 'Vai para a pasta Downloads do seu computador.'
    default:
      return 'Vai para a pasta de downloads do seu aparelho.'
  }
}
