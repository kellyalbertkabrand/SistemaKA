// Pós-build: gera páginas HTML com metadados próprios (Open Graph) para as rotas
// públicas cujo LINK aparece com prévia no WhatsApp/redes. Como o app é um SPA
// (o WhatsApp não roda JavaScript), cada preview precisa de um HTML estático com
// os <meta> certos. O HTML gerado é uma cópia do index.html (mesmos bundles), só
// com título/descrição/imagem trocados; o React continua carregando normalmente.
//
// Os redirecionamentos (/conecta -> /estudio-conecta.html etc.) estão em
// public/_redirects, SEMPRE antes do catch-all do SPA.
//
// ⚠️ As imagens de prévia (public/og/estudio-<slug>.png) são geradas à parte,
// por scripts/gerar-og-marcas.py, e ficam versionadas. Marca nova = rodar
// aquele script e acrescentar uma linha em MARCAS aqui e em _redirects.

import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const dist = resolve('dist')
const index = readFileSync(resolve(dist, 'index.html'), 'utf8')

const SITE = 'https://estudiodemarca.kellyalbert.com.br'

/**
 * Troca um <meta> pelo nome do atributo. O `\s+` é essencial: no index.html os
 * atributos ficam em LINHAS separadas (`<meta\n  name="description"\n
 * content="…" />`), e um regex sem isso não casa — era por isso que a DESCRIÇÃO
 * da prévia continuava a genérica do app (só o título trocava).
 */
function trocarMeta(html, attr, nome, valor) {
  const re = new RegExp(`(<meta\\s+${attr}="${nome}"\\s+content=")[^"]*(")`, 'i')
  return html.replace(re, `$1${valor}$2`)
}

/** Troca os metadados de preview do HTML por novos valores. */
function comMeta(html, { titulo, descricao, imagem, imagemAlt, url, site }) {
  let saida = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${titulo}</title>`)
  saida = trocarMeta(saida, 'name', 'description', descricao)
  saida = trocarMeta(saida, 'property', 'og:title', titulo)
  saida = trocarMeta(saida, 'property', 'og:description', descricao)
  saida = trocarMeta(saida, 'property', 'og:site_name', site ?? 'Kelly Albert · KA')
  saida = trocarMeta(saida, 'name', 'twitter:title', titulo)
  saida = trocarMeta(saida, 'name', 'twitter:description', descricao)
  if (imagem) {
    saida = trocarMeta(saida, 'property', 'og:image', imagem)
    saida = trocarMeta(saida, 'name', 'twitter:image', imagem)
    saida = trocarMeta(saida, 'property', 'og:image:alt', imagemAlt ?? titulo)
  }
  if (url) {
    saida = trocarMeta(saida, 'property', 'og:url', url)
    saida = saida.replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
  }
  return saida
}

// --- Os estúdios de marca ---------------------------------------------------
// A prévia que a KA manda no WhatsApp: o LOGOTIPO da marca e, em negrito,
// "Estúdio de Marca · <Marca>" — não mais o endereço do sistema dela.
// `de` = o artigo certo de cada marca ("do Conecta", "da Forma"), como em
// logos.ts: "da Lucas Martini" sairia errado numa frase escrita para o cliente.
const MARCAS = [
  { slug: 'conecta', nome: 'Conecta', de: 'do Conecta', alt: 'Conecta · Núcleo de Negócios ACIGRA' },
  { slug: 'forma', nome: 'Forma', de: 'da Forma', alt: 'Forma · Ambientes Personalizados' },
  { slug: 'martini', nome: 'Lucas Martini', de: 'do Lucas Martini', alt: 'Lucas Martini · Proteção & Sucessão' },
  { slug: 'shapes', nome: 'Shapes', de: 'da Shapes', alt: 'Shapes · objetos com alma' },
  { slug: 'grazi', nome: 'Grazi Martini', de: 'da Grazi Martini', alt: '@sougrazimartini' },
  { slug: 'ka', nome: 'KA', de: 'da KA', alt: 'KA | Inteligência para Marcas' },
]

const paginas = [
  {
    arquivo: 'formulario.html',
    titulo: 'IKIGAI Empresarial | Projeto Marca com Essência© · Etapa 01',
    descricao:
      'Preencha esta etapa do seu projeto de marca. Suas respostas ficam salvas ' +
      'automaticamente: pode parar e continuar depois pelo mesmo link.',
  },
  ...MARCAS.map(({ slug, nome, de, alt }) => ({
    arquivo: `estudio-${slug}.html`,
    titulo: `Estúdio de Marca · ${nome}`,
    descricao:
      `Aqui você monta as publicações ${de}: escolha o modelo, troque a foto e ` +
      'o texto e baixe a arte pronta. A identidade da marca já vem no lugar.',
    imagem: `${SITE}/og/estudio-${slug}.png`,
    imagemAlt: alt,
    url: `${SITE}/${slug}`,
    site: `Estúdio de Marca · ${nome}`,
  })),
]

for (const p of paginas) {
  writeFileSync(resolve(dist, p.arquivo), comMeta(index, p))
  console.log(`gerado dist/${p.arquivo}`)
}
