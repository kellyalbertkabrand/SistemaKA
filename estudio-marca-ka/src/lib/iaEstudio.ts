// ============================================================================
// ASSISTENTE DE IA DO ESTÚDIO (dez/2026)
//
// A KA escreve o que quer em português ("um carrossel de 6 cards sobre por que
// posicionamento não é slogan") e a IA devolve os cards PRONTOS para o editor.
//
// ⚠️ A IA NÃO DESENHA. Ela escolhe o MODELO e preenche os CAMPOS que já
// existem naquele modelo — texto, cor da paleta, textura, número de estrelas.
// Fonte, moldura, cabeçalho, rodapé, proporção: nada disso está no alcance
// dela. É o mesmo travamento que a KA vende ao cliente; a identidade não tem
// como quebrar, por construção.
//
// Por isso TUDO o que volta passa por `validarCards` antes de encostar no
// card: id de modelo que não existe, campo que não existe, opção de paleta
// inventada, número fora da faixa — tudo é descartado, e o que sobra entra por
// cima dos valores padrão. Uma alucinação vira, no pior caso, um campo que a
// IA deixou em branco; nunca um card quebrado.
//
// A chave da Anthropic fica SÓ na função de servidor (netlify/functions/
// estudio-ia.mjs), como no assistente de contratos. Nunca no navegador.
// ============================================================================

import type { Campo, Template, ValoresPeca } from '../templates/types'
import { valoresPadrao } from '../templates/types'
import { TEXTURAS_KA } from '../templates/ka/texturas'

/** Um card pronto para virar peça ou slide. */
export interface CardIa {
  templateId: string
  valores: ValoresPeca
}

/** O que a IA pode preencher num modelo (o que vai no pedido). */
interface CampoIa {
  id: string
  label: string
  tipo: Campo['tipo']
  obrigatorio?: boolean
  ajuda?: string
  /** Valores aceitos (select, paleta, textura). Fora desta lista é descartado. */
  opcoes?: { valor: string; rotulo: string }[]
  min?: number
  max?: number
  /** Campo de foto: quem sobe o arquivo é a pessoa, não a IA. */
  fotoDaPessoa?: true
}

export interface ModeloIa {
  id: string
  nome: string
  descricao: string
  campos: CampoIa[]
}

/** Os campos que a IA tem permissão de preencher (os outros ela nem vê). */
const PREENCHIVEIS: Campo['tipo'][] = [
  'texto',
  'textarea',
  'select',
  'paleta',
  'textura',
  'estrelas',
  'range',
  'cor',
]

/**
 * Descreve os modelos da marca para a IA: o que cada card é e quais campos
 * ele tem. É daqui que ela aprende a sintaxe de destaque de cada marca — o
 * texto de `ajuda` do campo já explica (ex.: aspas e *asteriscos* viram
 * negrito), então a regra viaja junto com o campo, sem precisar ser repetida
 * no prompt do servidor.
 */
export function catalogoParaIa(templates: Template[]): ModeloIa[] {
  return templates.map((t) => ({
    id: t.id,
    nome: t.nome,
    descricao: t.descricao,
    campos: t.campos
      .filter((c) => PREENCHIVEIS.includes(c.tipo) || c.tipo === 'imagem')
      .map((c): CampoIa => {
        const base: CampoIa = { id: c.id, label: c.label, tipo: c.tipo }
        if (c.obrigatorio) base.obrigatorio = true
        if (c.ajuda) base.ajuda = c.ajuda
        if (c.tipo === 'imagem') base.fotoDaPessoa = true
        if (c.tipo === 'select' || c.tipo === 'paleta') {
          base.opcoes = c.opcoes.map((o) => ({ valor: o.valor, rotulo: o.rotulo }))
        }
        if (c.tipo === 'textura') {
          base.opcoes = TEXTURAS_KA.map((t) => ({ valor: t.id, rotulo: t.rotulo }))
        }
        if (c.tipo === 'range') {
          base.min = c.min
          base.max = c.max
        }
        if (c.tipo === 'estrelas') {
          base.min = 1
          base.max = 5
        }
        return base
      }),
  }))
}

/** Valor de texto, respeitando o limite do campo quando há um.
 *
 *  Também tira o TRAVESSÃO: "sem travessões" é padrão da casa (a KA pediu
 *  isso em todo texto da marca) e a instrução sozinha não garante — a IA
 *  escorrega. Entre espaços vira "·"; colado, vira hífen. */
function texto(valor: unknown, c: Campo): string | null {
  if (typeof valor !== 'string') return null
  const limpo = valor
    .replace(/\r\n/g, '\n')
    .replace(/ [—–] /g, ' · ')
    .replace(/[—–]/g, '-')
    .trim()
  if (!limpo) return null
  const max = c.tipo === 'texto' || c.tipo === 'textarea' ? c.maxLen : undefined
  return max && limpo.length > max ? limpo.slice(0, max) : limpo
}

/** Número dentro de uma faixa (fora dela, encosta no limite). */
function naFaixa(valor: unknown, min: number, max: number): number | null {
  const n = typeof valor === 'number' ? valor : Number(String(valor).replace(',', '.'))
  if (!Number.isFinite(n)) return null
  return Math.min(max, Math.max(min, Math.round(n)))
}

/**
 * Peneira o que a IA devolveu para UM modelo: só campos que existem, só
 * valores aceitos. Devolve os valores já por cima dos padrões do modelo.
 */
export function validarValores(template: Template, cru: unknown): ValoresPeca {
  const base = valoresPadrao(template.campos)
  if (!cru || typeof cru !== 'object') return base

  const entrada = cru as Record<string, unknown>
  for (const c of template.campos) {
    if (!(c.id in entrada)) continue
    const valor = entrada[c.id]

    // Foto é da pessoa: a IA não sobe arquivo, e um "valor" aqui só poria
    // lixo no lugar da imagem.
    if (c.tipo === 'imagem') continue

    if (c.tipo === 'texto' || c.tipo === 'textarea') {
      const t = texto(valor, c)
      if (t !== null) base[c.id] = t
      continue
    }

    if (c.tipo === 'select' || c.tipo === 'paleta') {
      const v = String(valor ?? '')
      // Só o que está na lista de opções daquele campo. Opção inventada some.
      if (c.opcoes.some((o) => o.valor === v)) base[c.id] = v
      continue
    }

    if (c.tipo === 'textura') {
      // Hoje só a KA tem textura, e a lista é esta. Textura inventada some.
      const v = String(valor ?? '')
      if (TEXTURAS_KA.some((t) => t.id === v)) base[c.id] = v
      continue
    }

    if (c.tipo === 'estrelas') {
      const n = naFaixa(valor, 1, 5)
      if (n !== null) base[c.id] = n
      continue
    }

    if (c.tipo === 'range') {
      const n = naFaixa(valor, c.min, c.max)
      if (n !== null) base[c.id] = n
      continue
    }

    if (c.tipo === 'cor') {
      const v = String(valor ?? '').trim()
      const naLista = (c.opcoes ?? []).some((o) => o.valor === v)
      if (naLista || /^#[0-9a-fA-F]{6}$/.test(v)) base[c.id] = v
      continue
    }
  }

  return base
}

/** Peneira a resposta inteira (a lista de cards). */
export function validarCards(cru: unknown, templates: Template[], fixo?: Template): CardIa[] {
  const lista = Array.isArray(cru) ? cru : []
  const out: CardIa[] = []

  for (const item of lista.slice(0, 10)) {
    if (!item || typeof item !== 'object') continue
    const obj = item as Record<string, unknown>
    // Com modelo fixo (editor de peça única), a IA não escolhe o modelo.
    const t = fixo ?? templates.find((x) => x.id === String(obj.modelo ?? obj.templateId ?? ''))
    if (!t) continue
    out.push({ templateId: t.id, valores: validarValores(t, obj.valores) })
  }

  return out
}

export interface RespostaIa {
  cards: CardIa[]
  /** Uma frase do que a IA montou (aparece na barra). */
  resumo: string
}

/**
 * Pede os cards à função de servidor. `fixo` = o modelo já está escolhido
 * (editor de peça única); sem ele, a IA escolhe os modelos do carrossel.
 */
export async function pedirCardsIa(opcoes: {
  marca: string
  marcaNome: string
  pedido: string
  templates: Template[]
  fixo?: Template
  quantos?: number
}): Promise<RespostaIa> {
  const { marca, marcaNome, pedido, templates, fixo, quantos } = opcoes
  const catalogo = fixo ? catalogoParaIa([fixo]) : catalogoParaIa(templates)

  const r = await fetch('/.netlify/functions/estudio-ia', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      marca,
      marcaNome,
      pedido: pedido.slice(0, 4000),
      catalogo,
      // Peça única = 1 card no modelo aberto. Carrossel = até 10.
      quantos: fixo ? 1 : Math.min(10, Math.max(1, quantos ?? 0)) || undefined,
      modoFixo: fixo ? fixo.id : undefined,
    }),
  })

  const dados = (await r.json().catch(() => ({}))) as {
    cards?: unknown
    resumo?: string
    erro?: string
  }
  if (dados.erro) throw new Error(dados.erro)
  if (!r.ok) throw new Error('A IA não respondeu agora. Tente de novo em alguns segundos.')

  const cards = validarCards(dados.cards, templates, fixo)
  if (!cards.length) {
    throw new Error('A IA respondeu, mas nada do que ela mandou serviu para estes modelos. Tente reescrever o pedido.')
  }
  return { cards, resumo: String(dados.resumo ?? '').slice(0, 400) }
}

/**
 * Junta o card da IA com o que JÁ estava no editor, preservando a MÍDIA.
 *
 * ⚠️ Sem isto a pessoa perde a foto: `validarValores` parte dos valores padrão
 * do modelo, então o card que volta vem sem a imagem que ela já tinha subido.
 * Guardamos toda chave que começa com o id de um campo de imagem — assim os
 * companheiros (`_area`, `_kind`, `_x`, `_y`, `_zoom`, `_larg`, `_alt`) vêm
 * junto, sem precisar listar um a um.
 */
export function preservarMidia(
  atual: ValoresPeca,
  novos: ValoresPeca,
  template: Template,
): ValoresPeca {
  const out: ValoresPeca = { ...novos }
  const fotos = template.campos.filter((c) => c.tipo === 'imagem').map((c) => c.id)
  if (!fotos.length) return out

  for (const [chave, valor] of Object.entries(atual)) {
    const ehMidia = fotos.some((id) => chave === id || chave.startsWith(`${id}_`))
    if (ehMidia && valor !== '' && valor !== undefined) out[chave] = valor
  }
  return out
}
