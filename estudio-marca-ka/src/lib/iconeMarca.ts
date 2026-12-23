// ============================================================================
// Ícone do ATALHO na tela do celular, por MARCA (dez/2026).
//
// Quando a pessoa salva o link na tela de início, o aparelho usa o que estiver
// declarado no <head> NAQUELE momento: o iPhone lê o `apple-touch-icon` e o
// `apple-mobile-web-app-title`; o Android lê o `manifest`. Como o app é uma
// SPA (um index.html só), o <head> nasce com o ícone da KA para todo mundo —
// e um cliente da Forma salvava um "KA" na tela do celular dele.
//
// Aqui o <head> é reescrito conforme o estúdio aberto: entra o monograma da
// marca (o C do Conecta, o F da Forma…) e o nome dela. Ao sair do estúdio,
// volta tudo ao da KA.
//
// ⚠️ Trocar o `href` de um <link> que já existe nem sempre é respeitado — o
// link é REMOVIDO e inserido de novo, que é o caminho que os navegadores
// tratam como declaração nova.
// ============================================================================

export interface IconeMarca {
  /** Nome curto que aparece embaixo do ícone (o iPhone corta em ~12 letras). */
  nome: string
  /** Cor da barra do navegador. */
  tema: string
  /**
   * `false` quando a marca NÃO tem monograma próprio em `public/icones/<slug>/`
   * e segue com o da KA. É o caso da Grazi (não há arquivo de logotipo dela no
   * projeto). O manifest dela existe mesmo assim, porque é ele que faz o
   * ATALHO abrir o estúdio dela em vez da raiz.
   */
  temIcones?: boolean
}

/** Marcas com pasta própria em `public/icones/<slug>/`. */
export const ICONES_MARCA: Record<string, IconeMarca> = {
  conecta: { nome: 'Estúdio Conecta', tema: '#1B2A4A' },
  forma: { nome: 'Estúdio Forma', tema: '#5E4433' },
  grazi: { nome: 'Estúdio Grazi', tema: '#AF7632', temIcones: false },
  ka: { nome: 'Estúdio KA', tema: '#152535' },
  martini: { nome: 'Estúdio Martini', tema: '#37433B' },
  shapes: { nome: 'Estúdio Shapes', tema: '#FF7829' },
}

// O estado original do index.html, para conseguir voltar atrás.
const PADRAO = {
  pasta: '/icones',
  nome: 'Estúdio KA',
  tema: '#152535',
  manifest: '/site.webmanifest',
}

function trocarLink(rel: string, href: string, extras: Record<string, string> = {}) {
  document.head.querySelectorAll(`link[rel="${rel}"]${extras.sizes ? `[sizes="${extras.sizes}"]` : ''}`).forEach((l) => l.remove())
  const l = document.createElement('link')
  l.rel = rel
  l.href = href
  Object.entries(extras).forEach(([k, v]) => l.setAttribute(k, v))
  document.head.appendChild(l)
}

function trocarMeta(name: string, conteudo: string) {
  let m = document.head.querySelector(`meta[name="${name}"]`)
  if (!m) {
    m = document.createElement('meta')
    m.setAttribute('name', name)
    document.head.appendChild(m)
  }
  m.setAttribute('content', conteudo)
}

/** Põe no <head> o ícone e o nome da marca. `null` volta ao da KA. */
export function aplicarIconeDaMarca(slug: string | null) {
  const marca = slug ? ICONES_MARCA[slug] : undefined
  // A pasta do MANIFEST e a pasta dos ÍCONES podem ser diferentes: ver temIcones.
  const manifest = marca ? `${PADRAO.pasta}/${slug}/manifest.webmanifest` : PADRAO.manifest
  const pasta = marca && marca.temIcones !== false ? `${PADRAO.pasta}/${slug}` : PADRAO.pasta
  // `?v=` força o navegador a reler o arquivo em vez de usar o da marca anterior.
  const v = `?v=${slug ?? 'ka'}`

  trocarLink('apple-touch-icon', `${pasta}/apple-touch-icon.png${v}`, { sizes: '180x180' })
  trocarLink('icon', `${pasta}/favicon-32.png${v}`, { type: 'image/png', sizes: '32x32' })
  trocarLink('icon', `${pasta}/icone-192.png${v}`, { type: 'image/png', sizes: '192x192' })
  trocarLink('manifest', manifest + v)
  trocarMeta('apple-mobile-web-app-title', marca?.nome ?? PADRAO.nome)
  trocarMeta('theme-color', marca?.tema ?? PADRAO.tema)
}
