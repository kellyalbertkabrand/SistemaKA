// ============================================================================
// Baixar o LOGOTIPO da marca: PNG com fundo transparente, PDF e SVG (vetor).
//
// Três cuidados que valem o comentário:
//
// 1. TROCAR A COR pelo canal alfa. Num logo de uma cor só o desenho está no
//    alfa, não na tinta. Pintar `source-in` sobre o alfa troca a cor e mantém
//    o traçado e o antisserrilhado das bordas intactos.
//
// 2. APARAR a transparência das bordas. Os SVGs oficiais da Shapes têm todos
//    a mesma moldura (viewBox 2855×897), então o símbolo da concha ocupa um
//    cantinho dela. Sem aparar, "4000 px" entregaria um símbolo de 800 px no
//    meio de um vazio enorme. Aparamos sempre e medimos DEPOIS — assim a
//    largura pedida é a largura do desenho, em qualquer versão.
//
// 3. O SVG é rasterizado em DUAS passadas justamente por causa do item 2: a
//    primeira descobre que fatia da moldura o desenho ocupa, a segunda
//    rasteriza grande o bastante para o desenho aparado sair na medida certa.
// ============================================================================

/** Quanto o canvas intermediário pode crescer (evita estourar a memória). */
const TETO_CANVAS = 9000

export interface OpcoesLogo {
  /** Hex da cor. `null` = usar o arquivo como está (original do designer). */
  cor: string | null
  /** Largura final do DESENHO (já aparado), em pixels. */
  largura: number
}

/** Pedaço de um SVG, em unidades do viewBox: [x, y, largura, altura]. */
export type Recorte = [number, number, number, number]

function carregarImagem(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, erro) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => ok(img)
    img.onerror = () => erro(new Error(`Não consegui carregar ${src}`))
    img.src = src
  })
}

function contexto(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = c.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('O navegador não deixou desenhar no canvas.')
  return ctx
}

/** Caixa do que NÃO é transparente. `null` quando a imagem é toda vazia. */
function caixaDoDesenho(
  ctx: CanvasRenderingContext2D,
  larg: number,
  alt: number,
): { x: number; y: number; w: number; h: number } | null {
  const dados = ctx.getImageData(0, 0, larg, alt).data
  let x0 = larg
  let y0 = alt
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < alt; y++) {
    for (let x = 0; x < larg; x++) {
      // alfa > 8 ignora a poeira de antisserrilhado quase invisível
      if (dados[(y * larg + x) * 4 + 3] > 8) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  if (x1 < 0) return null
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

/** Desenha a imagem num canvas do tamanho natural (para medir a caixa). */
function paraCanvas(img: HTMLImageElement, larg: number, alt: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(larg))
  c.height = Math.max(1, Math.round(alt))
  contexto(c).drawImage(img, 0, 0, c.width, c.height)
  return c
}

/** Repinta tudo o que é opaco com `cor`, preservando o alfa (o traçado). */
function repintar(c: HTMLCanvasElement, cor: string): void {
  const ctx = contexto(c)
  ctx.globalCompositeOperation = 'source-in'
  ctx.fillStyle = cor
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.globalCompositeOperation = 'source-over'
}

/** Recorta a caixa do desenho e devolve um canvas na largura pedida. */
function apararEEscalar(base: HTMLCanvasElement, largura: number): HTMLCanvasElement {
  const ctx = contexto(base)
  const caixa = caixaDoDesenho(ctx, base.width, base.height) ?? {
    x: 0,
    y: 0,
    w: base.width,
    h: base.height,
  }
  const escala = largura / caixa.w
  const saida = document.createElement('canvas')
  saida.width = Math.max(1, Math.round(caixa.w * escala))
  saida.height = Math.max(1, Math.round(caixa.h * escala))
  const sctx = contexto(saida)
  sctx.imageSmoothingQuality = 'high'
  sctx.drawImage(base, caixa.x, caixa.y, caixa.w, caixa.h, 0, 0, saida.width, saida.height)
  return saida
}

/** Troca os fills escuros do SVG pela cor escolhida (vetor continua vetor). */
export function svgNaCor(texto: string, cor: string | null): string {
  if (!cor) return texto
  const escuro = (hex: string) => {
    const h = hex.replace('#', '')
    const n = h.length === 3 ? h.split('').map((d) => d + d).join('') : h
    if (n.length !== 6) return false
    const r = parseInt(n.slice(0, 2), 16)
    const g = parseInt(n.slice(2, 4), 16)
    const b = parseInt(n.slice(4, 6), 16)
    // Luminância perceptual: só repinta o que é o traço do logo, não um
    // eventual detalhe claro que o arquivo tenha.
    return (r * 299 + g * 587 + b * 114) / 1000 < 110
  }
  return texto
    .replace(/fill="(#[0-9a-fA-F]{3,6})"/g, (todo, hex: string) => (escuro(hex) ? `fill="${cor}"` : todo))
    .replace(/fill:\s*(#[0-9a-fA-F]{3,6})/g, (todo, hex: string) => (escuro(hex) ? `fill:${cor}` : todo))
}

/**
 * Recorta um pedaço do SVG trocando o viewBox — e continua VETOR.
 *
 * Os arquivos oficiais da Shapes são PRANCHAS: `logo-lockup-horizontal.svg`
 * traz os três lockups (shapes · shapes STUDIO · shapes DESIGN) lado a lado
 * na mesma moldura. Apontar o viewBox para um deles mostra só aquele, sem
 * rasterizar nada e sem mexer nos traçados.
 */
export function svgRecortado(texto: string, recorte?: Recorte): string {
  if (!recorte) return texto
  const [x, y, w, h] = recorte
  // Uma folguinha para não raspar o antisserrilhado da borda; o aparo
  // automático tira o vazio que sobrar.
  const folga = Math.max(w, h) * 0.01
  const vb = `${x - folga} ${y - folga} ${w + folga * 2} ${h + folga * 2}`
  return texto.replace(/<svg\b([^>]*)>/, (_todo, atributos: string) => {
    const limpo = atributos
      .replace(/\sviewBox="[^"]*"/g, '')
      .replace(/\s(width|height)="[^"]*"/g, '')
    return `<svg${limpo} viewBox="${vb}">`
  })
}

/** Rasteriza um SVG com o desenho aparado saindo na largura pedida. */
async function canvasDoVetor(
  url: string,
  { cor, largura }: OpcoesLogo,
  recorte?: Recorte,
): Promise<HTMLCanvasElement> {
  const texto = svgRecortado(svgNaCor(await (await fetch(url)).text(), cor), recorte)
  const comTamanho = (alvo: number) =>
    texto.replace(/<svg\b([^>]*)>/, (_todo, atributos: string) => {
      const limpo = atributos.replace(/\s(width|height)="[^"]*"/g, '')
      return `<svg${limpo} width="${alvo}">`
    })

  const rasterizar = async (alvo: number) => {
    const blob = new Blob([comTamanho(alvo)], { type: 'image/svg+xml;charset=utf-8' })
    const href = URL.createObjectURL(blob)
    try {
      const img = await carregarImagem(href)
      const prop = img.naturalHeight / (img.naturalWidth || 1)
      return paraCanvas(img, alvo, Math.round(alvo * (prop || 1)))
    } finally {
      URL.revokeObjectURL(href)
    }
  }

  // 1ª passada: descobre que fatia da moldura o desenho ocupa.
  const sonda = await rasterizar(1200)
  const caixa = caixaDoDesenho(contexto(sonda), sonda.width, sonda.height)
  const fatia = caixa ? caixa.w / sonda.width : 1
  // 2ª passada: rasteriza grande o bastante para o aparado dar a largura certa.
  const alvo = Math.min(TETO_CANVAS, Math.ceil(largura / Math.max(0.02, fatia)))
  return apararEEscalar(await rasterizar(alvo), largura)
}

/** Rasteriza um PNG (opcionalmente repintado) na largura pedida. */
async function canvasDoPng(url: string, { cor, largura }: OpcoesLogo): Promise<HTMLCanvasElement> {
  const img = await carregarImagem(url)
  // Desenha num tamanho confortável antes de aparar, para não perder nitidez
  // quando o arquivo de origem for menor que a largura pedida.
  const alvo = Math.min(TETO_CANVAS, Math.max(img.naturalWidth, largura))
  const base = paraCanvas(img, alvo, Math.round((alvo * img.naturalHeight) / (img.naturalWidth || 1)))
  if (cor) repintar(base, cor)
  return apararEEscalar(base, largura)
}

/** O canvas final do logo, venha ele de SVG ou de PNG. */
export async function canvasDoLogo(
  origem: { vetor?: string; arquivo: string; recorte?: Recorte },
  opcoes: OpcoesLogo,
): Promise<HTMLCanvasElement> {
  if (origem.vetor) return canvasDoVetor(origem.vetor, opcoes, origem.recorte)
  return canvasDoPng(origem.arquivo, opcoes)
}

export function canvasParaPng(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((ok, erro) => {
    c.toBlob((b) => (b ? ok(b) : erro(new Error('Não consegui gerar o PNG.'))), 'image/png')
  })
}

// ---------------------------------------------------------------------------
// PDF
// ---------------------------------------------------------------------------

/** Compacta com zlib (o que o PDF chama de FlateDecode). */
async function comprimir(bytes: Uint8Array): Promise<Uint8Array> {
  const Compressao = (globalThis as { CompressionStream?: typeof CompressionStream }).CompressionStream
  if (!Compressao) throw new Error('Este navegador não gera PDF. Baixe em PNG — a imagem é a mesma.')
  const fluxo = new Blob([bytes as BlobPart]).stream().pipeThrough(new Compressao('deflate'))
  return new Uint8Array(await new Response(fluxo).arrayBuffer())
}

/**
 * Monta um PDF de uma página com o logo e FUNDO TRANSPARENTE.
 *
 * A transparência é feita como o PDF manda: a imagem vai em RGB e o canal
 * alfa vai à parte, como /SMask em tons de cinza. Por isso o arquivo tem dois
 * streams. O /Group Transparency na página é o que faz o leitor respeitar o
 * recorte em vez de pintar um fundo branco.
 *
 * ⚠️ O desenho dentro do PDF é uma IMAGEM em alta resolução, não um traçado
 * vetorial. Para quem precisa de vetor de verdade (gráfica, letreiro), o
 * caminho é o SVG — por isso a tela oferece os dois.
 */
export async function pdfDoCanvas(c: HTMLCanvasElement, dpi = 300): Promise<Blob> {
  const { width: w, height: h } = c
  const dados = contexto(c).getImageData(0, 0, w, h).data
  const rgb = new Uint8Array(w * h * 3)
  const alfa = new Uint8Array(w * h)
  for (let i = 0, p = 0; i < w * h; i++, p += 3) {
    rgb[p] = dados[i * 4]
    rgb[p + 1] = dados[i * 4 + 1]
    rgb[p + 2] = dados[i * 4 + 2]
    alfa[i] = dados[i * 4 + 3]
  }
  const [zRgb, zAlfa] = await Promise.all([comprimir(rgb), comprimir(alfa)])

  // Página do tamanho exato do logo na resolução escolhida (72 pt = 1 polegada).
  const pw = +((w / dpi) * 72).toFixed(2)
  const ph = +((h / dpi) * 72).toFixed(2)
  const conteudo = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`

  const texto = (s: string) => new TextEncoder().encode(s)
  const partes: Uint8Array[] = []
  const posicoes: number[] = []
  let tamanho = 0
  const por = (b: Uint8Array) => {
    partes.push(b)
    tamanho += b.length
  }
  const objeto = (n: number, corpo: string, fluxo?: Uint8Array) => {
    posicoes[n] = tamanho
    por(texto(`${n} 0 obj\n${corpo}\n`))
    if (fluxo) {
      por(texto('stream\n'))
      por(fluxo)
      por(texto('\nendstream\n'))
    }
    por(texto('endobj\n'))
  }

  por(texto('%PDF-1.5\n%\xE2\xE3\xCF\xD3\n'))
  objeto(1, '<< /Type /Catalog /Pages 2 0 R >>')
  objeto(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  objeto(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] ` +
      `/Group << /S /Transparency /CS /DeviceRGB >> ` +
      `/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`,
  )
  objeto(
    4,
    `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB ` +
      `/BitsPerComponent 8 /Filter /FlateDecode /SMask 6 0 R /Length ${zRgb.length} >>`,
    zRgb,
  )
  objeto(5, `<< /Length ${conteudo.length} >>`, texto(conteudo))
  objeto(
    6,
    `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceGray ` +
      `/BitsPerComponent 8 /Filter /FlateDecode /Length ${zAlfa.length} >>`,
    zAlfa,
  )

  const inicioXref = tamanho
  let xref = 'xref\n0 7\n0000000000 65535 f \n'
  for (let n = 1; n <= 6; n++) xref += `${String(posicoes[n]).padStart(10, '0')} 00000 n \n`
  xref += `trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF\n`
  por(texto(xref))

  return new Blob(partes as BlobPart[], { type: 'application/pdf' })
}

/** O SVG recolorido, pronto para baixar (vetor de verdade). */
export async function svgDoLogo(url: string, cor: string | null, recorte?: Recorte): Promise<Blob> {
  const texto = svgRecortado(svgNaCor(await (await fetch(url)).text(), cor), recorte)
  return new Blob([texto], { type: 'image/svg+xml;charset=utf-8' })
}
