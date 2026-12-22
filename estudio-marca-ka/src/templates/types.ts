import type { ComponentType } from 'react'
import type { FormatoPeca } from '../lib/database.types'

// ============================================================================
// Sistema de templates ("moldes com campos").
//
// Cada layout validado pela KA vira um Template: uma marca (cliente), um ou
// mais formatos suportados e uma lista de CAMPOS que o cliente preenche
// (texto, imagem, estrelas, seleção…). O componente `render` desenha a arte
// no tamanho real (1080px de largura) a partir dos valores dos campos.
// ============================================================================

export type CampoTipo =
  | 'texto'
  | 'textarea'
  | 'imagem'
  | 'estrelas'
  | 'select'
  | 'cor'
  | 'paleta'
  | 'forma'
  | 'textura'
  | 'range'

export interface CampoBase {
  id: string
  label: string
  tipo: CampoTipo
  ajuda?: string
  obrigatorio?: boolean
  /** Só aparece no editor quando OUTRO campo está com um destes valores.
   *  Ex.: as fotos 2 e 3 do mosaico somem quando a pessoa escolhe
   *  "uma foto só". O valor continua guardado — voltar a opção traz tudo
   *  de volta, nada se perde. */
  mostrarSe?: { campo: string; valor: string | string[] }
}

/** O campo deve aparecer agora? (sem `mostrarSe`, sempre.) */
export function campoVisivel(c: Campo, valores: Record<string, unknown>): boolean {
  if (!c.mostrarSe) return true
  const atual = String(valores[c.mostrarSe.campo] ?? '')
  const aceitos = Array.isArray(c.mostrarSe.valor) ? c.mostrarSe.valor : [c.mostrarSe.valor]
  return aceitos.includes(atual)
}

/** O valor guardado neste campo é um VÍDEO? (o tipo é gravado em `${id}_kind`;
 *  o valor em si pode ser `data:video...` ou um `blob:` do createObjectURL). */
export function valorEhVideo(id: string, valores: Record<string, unknown>): boolean {
  if (valores[`${id}_kind`] === 'video') return true
  const v = valores[id]
  return typeof v === 'string' && v.startsWith('data:video')
}

/** O card tem um vídeo que ele REALMENTE desenha?
 *
 *  ⚠️ Não basta procurar `data:video`/`_kind` em todos os valores, que era o que
 *  os dois editores faziam: um card que só mostra foto (todos os da Forma, por
 *  exemplo) pode acabar com um vídeo guardado — o `accept="image/*"` é só uma
 *  dica e o iPhone deixa passar vídeo assim mesmo. Aí o editor oferecia
 *  "baixar vídeo" e o export morria em "Este card não tem vídeo", porque não
 *  há `<video>` nenhum no card. Agora a pergunta é feita aos campos ESTE
 *  template declara que aceitam vídeo. */
export function temVideoNoCard(campos: Campo[], valores: Record<string, unknown>): boolean {
  return campos.some((c) => c.tipo === 'imagem' && c.aceitaVideo && valorEhVideo(c.id, valores))
}

export interface CampoTexto extends CampoBase {
  tipo: 'texto' | 'textarea'
  placeholder?: string
  padrao?: string
  maxLen?: number
}

export interface CampoImagem extends CampoBase {
  tipo: 'imagem'
  /**
   * O card desenha a foto DENTRO de uma área cujo tamanho o cliente muda
   * (o render lê `${id}_area`). Só então o editor mostra "Tamanho da foto".
   *
   * ⚠️ Nasceu de um bug (dez/2026): o slider aparecia em TODO campo de imagem,
   * inclusive nos 24 cards de foto sangrada, que o ignoram — a KA arrastava
   * "Tamanho da foto", nada acontecia, e parecia que o zoom estava quebrado.
   * Card novo com foto de fundo NÃO deve declarar `area`; quem recorta ali é o
   * Zoom. Conferido card a card, no navegador, comparando o desenho.
   */
  area?: boolean
  /** Tamanho inicial da foto (%) no slider "Tamanho da foto". Padrão 92. */
  areaPadrao?: number
  /** Aceita também vídeo (mp4/mov/webm) além de imagem. */
  aceitaVideo?: boolean
  /** Mostra controles separados de Largura e Altura da área (%). */
  redimensionavel2d?: boolean
}

export interface CampoEstrelas extends CampoBase {
  tipo: 'estrelas'
  padrao?: number
}

export interface CampoSelect extends CampoBase {
  tipo: 'select'
  opcoes: { valor: string; rotulo: string }[]
  padrao?: string
  /** Mostra as opções como botões visuais (chips). Para proporções (ex.: 16:9)
   *  desenha um retângulo na proporção, para a pessoa escolher olhando. */
  chips?: boolean
}

export interface CampoCor extends CampoBase {
  tipo: 'cor'
  padrao?: string
  /** Amostras (swatches) sugeridas, além do seletor livre. */
  opcoes?: { valor: string; rotulo?: string }[]
}

export interface CampoForma extends CampoBase {
  tipo: 'forma'
  padrao?: string
}

// Paleta fixa: mostra amostras (bolinhas) com a cor real, mas guarda a CHAVE
// (ex.: 'marinho') — não o hex. `cor` vazio/ausente = amostra "Automático".
export interface CampoPaleta extends CampoBase {
  tipo: 'paleta'
  padrao?: string
  opcoes: { valor: string; rotulo: string; cor?: string }[]
}

/** Textura de fundo (padrão geométrico) + intensidade. As opções vêm de
 *  TEXTURAS_KA; o valor guarda o id da textura e o companheiro `${id}_int`
 *  guarda a intensidade (0–100). */
export interface CampoTextura extends CampoBase {
  tipo: 'textura'
  padrao?: string
  intensidadePadrao?: number
}

/** Controle deslizante (slider) numérico simples — ex.: tamanho do texto. */
export interface CampoRange extends CampoBase {
  tipo: 'range'
  min: number
  max: number
  passo?: number
  padrao?: number
}

export type Campo =
  | CampoTexto
  | CampoImagem
  | CampoEstrelas
  | CampoSelect
  | CampoCor
  | CampoPaleta
  | CampoForma
  | CampoTextura
  | CampoRange

/** Dimensões reais (px) de cada formato suportado pelo template. */
export interface FormatoDef {
  formato: FormatoPeca
  rotulo: string
  largura: number
  altura: number
}

/** Valores preenchidos pelo cliente, indexados por `campo.id`. */
export type ValoresPeca = Record<string, string | number>

export interface RenderProps {
  valores: ValoresPeca
  formato: FormatoDef
}

export interface Template {
  id: string
  clienteSlug: string
  clienteNome: string
  nome: string
  descricao: string
  formatos: FormatoDef[]
  campos: Campo[]
  /** Componente que desenha a arte em tamanho real. */
  render: ComponentType<RenderProps>
}

/** Preenche os valores iniciais a partir dos padrões dos campos. */
export function valoresPadrao(campos: Campo[]): ValoresPeca {
  const v: ValoresPeca = {}
  for (const c of campos) {
    if (c.tipo === 'estrelas') v[c.id] = c.padrao ?? 5
    else if (c.tipo === 'select') v[c.id] = c.padrao ?? c.opcoes[0]?.valor ?? ''
    else if (c.tipo === 'paleta') v[c.id] = c.padrao ?? c.opcoes[0]?.valor ?? ''
    else if (c.tipo === 'cor') v[c.id] = c.padrao ?? '#000000'
    else if (c.tipo === 'forma') v[c.id] = c.padrao ?? 'shape-blob1'
    else if (c.tipo === 'range') v[c.id] = c.padrao ?? c.min
    else if (c.tipo === 'texto' || c.tipo === 'textarea') v[c.id] = c.padrao ?? ''
    else if (c.tipo === 'textura') {
      v[c.id] = c.padrao ?? 'nenhuma'
      v[`${c.id}_int`] = c.intensidadePadrao ?? 40
    } else if (c.tipo === 'imagem') v[`${c.id}_area`] = c.areaPadrao ?? 92
    else v[c.id] = ''
  }
  return v
}
