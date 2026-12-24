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

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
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

/** Troca um <link rel="..."> pelo href novo. */
function trocarLink(html, marcador, valor) {
  const re = new RegExp(`(<link ${marcador} href=")[^"]*(")`, 'i')
  if (!re.test(html)) throw new Error(`não achei o <link ${marcador}> no index.html`)
  return html.replace(re, `$1${valor}$2`)
}

/**
 * Põe no <head> SERVIDO o ícone, o manifest e o nome da marca.
 *
 * ⚠️ Isto não é repetição do src/lib/iconeMarca.ts — é o conserto do bug que
 * ele não consegue cobrir. Ao salvar o link na tela de início, o aparelho lê o
 * <head> que o SERVIDOR entregou; o iconeMarca.ts só reescreve depois, com
 * JavaScript. Resultado: o atalho salvo em /conecta nascia com o
 * `/site.webmanifest` da KA e abria o PAINEL dela (quando o start_url era
 * "/admin"). Agora o HTML de cada marca já nasce certo, e o JS só reaplica o
 * mesmo — vale também para a aba Estúdio do painel, que não tem HTML próprio.
 *
 * O nome e a cor saem do manifest da própria marca (fonte única). Marca sem
 * pasta de ícones (Grazi) fica com o da KA, como já ficava.
 */
function comIconesDaMarca(html, slug) {
  const manifest = `public/icones/${slug}/manifest.webmanifest`
  if (!existsSync(resolve(manifest))) return html
  const marca = JSON.parse(readFileSync(resolve(manifest), 'utf8'))
  let saida = trocarLink(html, 'rel="manifest"', `/icones/${slug}/manifest.webmanifest`)
  // ⚠️ Só troca o ícone que EXISTE: a Grazi tem manifest (para o atalho abrir
  // o estúdio dela) mas não tem arquivo de logotipo, então segue com o da KA.
  const icone = (marcador, arquivo) => {
    if (existsSync(resolve(`public/icones/${slug}/${arquivo}`))) {
      saida = trocarLink(saida, marcador, `/icones/${slug}/${arquivo}`)
    }
  }
  icone('rel="apple-touch-icon" sizes="180x180"', 'apple-touch-icon.png')
  icone('rel="icon" type="image/png" sizes="32x32"', 'favicon-32.png')
  icone('rel="icon" type="image/png" sizes="192x192"', 'icone-192.png')
  saida = trocarMeta(saida, 'name', 'apple-mobile-web-app-title', marca.short_name)
  saida = trocarMeta(saida, 'name', 'application-name', marca.short_name)
  saida = trocarMeta(saida, 'name', 'theme-color', marca.theme_color)
  return saida
}

/** Troca os metadados de preview do HTML por novos valores. */
function comMeta(html, { titulo, descricao, imagem, imagemAlt, url, site, marca, manifest }) {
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
  if (marca) saida = comIconesDaMarca(saida, marca)
  if (manifest) saida = trocarLink(saida, 'rel="manifest"', manifest)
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
    // O PAINEL DA KA. Existe por causa do atalho na tela de início: o aparelho
    // lê o manifest do <head> SERVIDO, e o padrão (/site.webmanifest) tem
    // start_url "/" — a página neutra. Salvando de /admin, o atalho abria a
    // raiz. Este HTML entrega /painel.webmanifest, com start_url "/admin".
    // Vale para as seções também (/clientes, /cobrancas…), ver _redirects.
    arquivo: 'admin.html',
    titulo: 'Painel · Estúdio de Marca KA',
    descricao:
      'Painel da KA | Inteligência para Marcas: estúdio de peças e gestão do negócio.',
    manifest: '/painel.webmanifest',
  },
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
    marca: slug,
  })),
]

for (const p of paginas) {
  writeFileSync(resolve(dist, p.arquivo), comMeta(index, p))
  console.log(`gerado dist/${p.arquivo}`)
}
