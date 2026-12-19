// ============================================================================
// FUNIL KA — o "ClickFunnels da KA" dentro do SaaS.
//
// Junta, numa tela só, o caminho de cada pessoa que chegou pelas ferramentas
// do site (Teste de valor percebido e Formulário de posicionamento) até virar
// cliente: em que ETAPA ela está, de onde veio, quanto o funil converte, a
// ligação com o MailerLite (cada etapa pode pôr a pessoa num grupo, e o grupo
// dispara a sequência de e-mails lá) e as mensagens de WhatsApp por etapa.
//
// Os dados são os MESMOS leads da aba Leads (coleção `leads`). O funil só
// acrescenta campos no documento: `funil_etapa`, `funil_movido_em` e
// `funil_historico`. A configuração (grupos e mensagens) fica em
// `funil_config/ka`.
// ============================================================================

import { addDoc, arrayUnion, collection, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { auth, db } from './firebase'
import {
  ferramentaDe,
  listarLeads,
  mensagemLead,
  tipoNegocio,
  ultimaAtividade,
  type FerramentaLead,
  type Lead,
} from './leads'

// ---- Etapas -----------------------------------------------------------------

export type EtapaFunil = 'entrou' | 'conversa' | 'sessao' | 'proposta' | 'cliente' | 'agora_nao'

export const ETAPAS: { valor: EtapaFunil; rotulo: string; dica: string }[] = [
  { valor: 'entrou', rotulo: 'Entrou', dica: 'Fez o teste ou o formulário do site.' },
  { valor: 'conversa', rotulo: 'Em conversa', dica: 'Você já chamou e a conversa começou.' },
  { valor: 'sessao', rotulo: 'Sessão marcada', dica: 'Sessão estratégica agendada.' },
  { valor: 'proposta', rotulo: 'Proposta enviada', dica: 'Recebeu a proposta do projeto.' },
  { valor: 'cliente', rotulo: 'Virou cliente', dica: 'Fechou o projeto.' },
  { valor: 'agora_nao', rotulo: 'Agora não', dica: 'Não é o momento; segue recebendo conteúdo.' },
]

/** As etapas que formam o caminho (a "Agora não" fica fora da conta de conversão). */
export const CAMINHO: EtapaFunil[] = ['entrou', 'conversa', 'sessao', 'proposta', 'cliente']

export function rotuloEtapa(e: EtapaFunil): string {
  return ETAPAS.find((x) => x.valor === e)?.rotulo ?? ''
}

// Campos que o funil grava no documento do lead.
interface CamposFunil {
  funil_etapa?: EtapaFunil | null
  funil_movido_em?: string | null
  funil_historico?: { etapa: EtapaFunil; em: string }[] | null
  /** Primeira e última visita com origem conhecida (gravadas pelo site, js/ka-origem.js). */
  origem_primeira?: OrigemVisita | null
  origem_ultima?: OrigemVisita | null
  /** Etiquetas (o motor de automações e a KA põem). */
  tags?: string[] | null
}
export type LeadFunil = Lead & CamposFunil

export interface OrigemVisita {
  source?: string | null
  medium?: string | null
  campaign?: string | null
  referrer?: string | null
  pagina?: string | null
  em?: string | null
}

/** "ig" / "instagram" / "l.instagram.com" → "Instagram"; vazio → "". */
export function rotuloOrigem(o: OrigemVisita | string | null | undefined): string {
  if (!o) return ''
  const src = typeof o === 'string' ? o : o.source || o.referrer || ''
  const med = typeof o === 'string' ? '' : (o.medium || '').toLowerCase()
  const t = src.toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '')
  if (!t) return ''
  const pago = /cpc|paid|ads|anuncio|patrocinado/.test(med) ? ' (anúncio)' : ''
  if (t === 'meta') return 'Instagram ou Facebook' + (pago || ' (anúncio)')
  if (/^(ig|insta|instagram)|instagram\.com/.test(t)) return 'Instagram' + pago
  if (/^(fb|facebook)|facebook\.com|fb\.com/.test(t)) return 'Facebook' + pago
  if (/google\./.test(t) || t === 'google') return 'Google' + pago
  if (/linkedin|lnkd\.in/.test(t)) return 'LinkedIn' + pago
  if (/youtube|youtu\.be/.test(t)) return 'YouTube' + pago
  if (/whatsapp|wa\.me/.test(t)) return 'WhatsApp'
  if (/tiktok/.test(t)) return 'TikTok' + pago
  if (/mailerlite|email|newsletter/.test(t)) return 'E-mail'
  if (/bni/.test(t)) return 'BNI'
  if (/indica/.test(t)) return 'Indicação'
  if (/kellyalbert\.com\.br/.test(t)) return 'Site'
  return t.split('/')[0] + pago
}

/** Etapa de um registro: a gravada pelo funil ou, se não houver, a deduzida do status da aba Leads. */
function etapaDoRegistro(l: LeadFunil): EtapaFunil {
  if (l.funil_etapa && ETAPAS.some((e) => e.valor === l.funil_etapa)) return l.funil_etapa
  if (l.status === 'sem_interesse') return 'agora_nao'
  if (l.status === 'contatado' || l.status === 'inscrito') return 'conversa'
  return 'entrou'
}

// ---- Pessoas ------------------------------------------------------------------

/**
 * Uma PESSOA no funil. Quem fez o teste E preencheu o formulário tem dois
 * registros (um em cada aba de Leads), mas no funil é uma pessoa só, num
 * cartão só: mudar a etapa grava em todos os registros dela (`ids`).
 */
export interface Pessoa {
  chave: string
  ids: string[]
  /** Registro mais recente: é o que abre na aba Leads. */
  principal: Lead
  nome: string
  email: string
  whatsapp: string
  negocio: string
  ferramentas: FerramentaLead[]
  etapa: EtapaFunil
  /** Quando entrou na etapa atual (ou, sem esse dado, quando chegou ao funil). */
  desde: string
  primeiro_em: string
  /** Etapa mais avançada do caminho que a pessoa já alcançou (para os números). */
  alcance: number
  /** De onde veio: utm_source, ou a página de origem, ou "direto". */
  fonte: string
  consentimento: boolean | null
  /** Também está na lista de e-mails e abre os e-mails. */
  abreEmails: boolean
  /** Resultado do teste, quando houver. */
  valorReal: number | null
  valorPercebido: number | null
  /** Todos os registros da pessoa (para a linha do tempo). */
  registros: LeadFunil[]
  /** "Veio de": a primeira origem conhecida e a mais recente ("" = sem dado). */
  origemPrimeira: string
  origemUltima: string
  tags: string[]
}

function chaveContato(l: Lead): string[] {
  const out: string[] = []
  if (l.email) out.push('e:' + l.email.trim().toLowerCase())
  const w = (l.whatsapp || '').replace(/\D/g, '')
  if (w.length >= 10) out.push('w:' + w.slice(-11))
  return out
}

function fonteDe(l: LeadFunil): string {
  const prim = l.origem_primeira?.source?.trim().toLowerCase()
  if (prim) return prim
  const src = (l.utm_source || '').trim().toLowerCase()
  if (src) return src
  const o = (l.origem || '').trim().toLowerCase()
  if (!o) return 'direto'
  // "https://kellyalbert.com.br/valorpercebido?x" → "valorpercebido"
  const semDominio = o.replace(/^https?:\/\/[^/]+/, '').replace(/[?#].*$/, '')
  return semDominio.replace(/^\/+|\/+$/g, '') || 'direto'
}

/**
 * Monta as pessoas do funil a partir dos leads. Ficam de fora os assinantes da
 * newsletter (importados do CSV do MailerLite: não têm nome nem WhatsApp); eles
 * só servem para marcar quem, das ferramentas, também abre os e-mails.
 */
export function montarPessoas(leads: Lead[]): Pessoa[] {
  const news = leads.filter((l) => ferramentaDe(l) === 'newsletter')
  const abremEmails = new Set(
    news.filter((l) => (l.ml_aberturas ?? 0) > 0 && l.email).map((l) => l.email!.trim().toLowerCase()),
  )
  const regs = leads.filter((l) => ferramentaDe(l) !== 'newsletter') as LeadFunil[]

  // União por e-mail OU WhatsApp (a mesma pessoa pode ter mudado um dos dois).
  const pai = regs.map((_, i) => i)
  const raiz = (i: number): number => (pai[i] === i ? i : (pai[i] = raiz(pai[i])))
  const porChave = new Map<string, number>()
  regs.forEach((l, i) => {
    for (const c of chaveContato(l)) {
      const j = porChave.get(c)
      if (j === undefined) porChave.set(c, i)
      else pai[raiz(i)] = raiz(j)
    }
  })
  const grupos = new Map<number, LeadFunil[]>()
  regs.forEach((l, i) => grupos.set(raiz(i), [...(grupos.get(raiz(i)) ?? []), l]))

  const pessoas: Pessoa[] = []
  grupos.forEach((g) => {
    g.sort((a, b) => (ultimaAtividade(b) > ultimaAtividade(a) ? 1 : -1))
    const principal = g[0]
    // A etapa vale a do registro movido por último no funil; sem movimento, a
    // mais avançada deduzida dos status.
    const movidos = g.filter((l) => l.funil_movido_em).sort((a, b) => (b.funil_movido_em! > a.funil_movido_em! ? 1 : -1))
    let etapa: EtapaFunil
    let desde: string
    if (movidos.length) {
      etapa = etapaDoRegistro(movidos[0])
      desde = movidos[0].funil_movido_em!
    } else {
      const deduzidas = g.map(etapaDoRegistro)
      etapa = deduzidas.includes('conversa') ? 'conversa' : deduzidas.includes('agora_nao') && deduzidas.every((e) => e === 'agora_nao') ? 'agora_nao' : 'entrou'
      desde = ultimaAtividade(principal)
    }
    const passou = new Set<EtapaFunil>([etapa])
    g.forEach((l) => (l.funil_historico ?? []).forEach((h) => passou.add(h.etapa)))
    if (etapa === 'conversa' || g.some((l) => l.status === 'contatado' || l.status === 'inscrito')) passou.add('conversa')
    const alcance = Math.max(0, ...CAMINHO.map((e, i) => (passou.has(e) ? i : 0)))

    const email = g.map((l) => l.email).find(Boolean)?.trim() ?? ''
    const comTeste = g.find((l) => ferramentaDe(l) === 'teste' && l.valor_real != null)
    const consent = g.map((l) => l.consentimento).filter((c) => typeof c === 'boolean') as boolean[]
    pessoas.push({
      chave: g.map((l) => l.id).sort()[0],
      ids: g.map((l) => l.id),
      principal,
      nome: g.map((l) => (l.nome || '').trim()).find(Boolean) || email || 'Sem nome',
      email,
      whatsapp: g.map((l) => l.whatsapp).find(Boolean) ?? '',
      negocio: g.map((l) => tipoNegocio(l)).find(Boolean) ?? '',
      ferramentas: Array.from(new Set(g.map(ferramentaDe))),
      etapa,
      desde,
      primeiro_em: g.map((l) => l.criado_em).filter(Boolean).sort()[0] || principal.criado_em,
      alcance,
      fonte: fonteDe(g[g.length - 1]), // o primeiro registro diz de onde a pessoa veio
      consentimento: consent.length ? consent.some(Boolean) : null,
      abreEmails: !!email && abremEmails.has(email.toLowerCase()),
      valorReal: comTeste?.valor_real ?? null,
      valorPercebido: comTeste?.valor_percebido ?? null,
      registros: g,
      ...origens(g),
      tags: Array.from(new Set(g.flatMap((l) => l.tags ?? []))),
    })
  })
  return pessoas.sort((a, b) => (b.desde > a.desde ? 1 : -1))
}

/** A origem mais antiga e a mais recente entre os registros da pessoa. */
function origens(g: LeadFunil[]): { origemPrimeira: string; origemUltima: string } {
  const cronologia = [...g].sort((a, b) => ((a.criado_em || '') > (b.criado_em || '') ? 1 : -1))
  const primeira =
    cronologia.map((l) => rotuloOrigem(l.origem_primeira)).find(Boolean) ||
    cronologia.map((l) => rotuloOrigem(l.utm_source ? { source: l.utm_source, medium: l.utm_medium } : null)).find(Boolean) ||
    ''
  const ultima =
    [...cronologia].reverse().map((l) => rotuloOrigem(l.origem_ultima)).find(Boolean) ||
    [...cronologia].reverse().map((l) => rotuloOrigem(l.utm_source ? { source: l.utm_source, medium: l.utm_medium } : null)).find(Boolean) ||
    primeira
  return { origemPrimeira: primeira, origemUltima: ultima }
}

export async function listarPessoas(): Promise<Pessoa[]> {
  return montarPessoas(await listarLeads())
}

/** Dias desde uma data ISO (0 = hoje). */
export function diasDesde(iso: string | null | undefined): number | null {
  if (!iso) return null
  const t = new Date(iso).getTime()
  if (isNaN(t)) return null
  return Math.max(0, Math.floor((Date.now() - t) / 86400000))
}

/**
 * Muda a etapa da pessoa (em todos os registros dela). Mantém a aba Leads
 * coerente: "Agora não" vira "Sem interesse" lá, e quem avança deixa de ser
 * "Novo".
 */
export async function moverPessoa(p: Pessoa, etapa: EtapaFunil): Promise<string> {
  const em = new Date().toISOString()
  const status =
    etapa === 'agora_nao' ? 'sem_interesse' : etapa === 'entrou' ? undefined : p.principal.status === 'inscrito' ? undefined : 'contatado'
  await Promise.all(
    p.ids.map((id) =>
      updateDoc(doc(db, 'leads', id), {
        funil_etapa: etapa,
        funil_movido_em: em,
        funil_historico: arrayUnion({ etapa, em }),
        atualizado_em: em,
        ...(status ? { status } : {}),
      }),
    ),
  )
  // Vira evento: aparece na linha do tempo e o motor de automações lê (pode
  // começar uma automação "quando entra na etapa" ou encerrar outra).
  try {
    await addDoc(collection(db, 'funil_eventos'), {
      tipo: 'etapa',
      etapa,
      de: p.etapa,
      texto: `Você moveu para "${rotuloEtapa(etapa)}"`,
      em,
      pendente: true,
      origem: 'estudio',
      lead_ids: p.ids,
      nome: p.nome || '',
      email: (p.email || '').toLowerCase(),
      whatsapp: p.whatsapp || '',
    })
  } catch {
    // A etapa já foi salva; sem o evento só não dispara automação.
  }
  return em
}

// ---- Configuração (grupos do MailerLite e mensagens) -----------------------

export interface ConfigFunil {
  /** Grupo do MailerLite de cada etapa (id do grupo; vazio = nenhum). */
  grupos: Partial<Record<EtapaFunil, string>>
  /** Ao mudar de etapa, tirar a pessoa do grupo da etapa anterior. */
  tirarDoAnterior: boolean
  /** Mensagem de WhatsApp de cada etapa (vazio = mensagem padrão). */
  mensagens: Partial<Record<EtapaFunil, string>>
}

export const CONFIG_PADRAO: ConfigFunil = { grupos: {}, tirarDoAnterior: true, mensagens: {} }

const REF_CONFIG = () => doc(db, 'funil_config', 'ka')

export async function lerConfig(): Promise<ConfigFunil> {
  const s = await getDoc(REF_CONFIG())
  if (!s.exists()) return { ...CONFIG_PADRAO }
  const d = s.data() as Partial<ConfigFunil>
  return {
    grupos: d.grupos ?? {},
    tirarDoAnterior: d.tirarDoAnterior ?? true,
    mensagens: d.mensagens ?? {},
  }
}

export async function salvarConfig(c: ConfigFunil): Promise<void> {
  await setDoc(REF_CONFIG(), { ...c, atualizado_em: new Date().toISOString() })
}

// ---- Mensagens de WhatsApp por etapa ----------------------------------------

/**
 * Textos de partida de cada etapa. A KA edita na tela; o que ela gravar vale
 * mais. Na etapa "Entrou", sem texto gravado, vai a mensagem que já cita o
 * resultado da pessoa (a mesma da aba Leads).
 */
export const MENSAGENS_PADRAO: Record<EtapaFunil, string> = {
  entrou: '',
  conversa:
    'Oi, {nome}! Tudo bem?\n\nPassando para saber se ficou alguma dúvida. Que tal uma conversa de 30 minutos para eu entender o momento da sua marca?',
  sessao:
    'Oi, {nome}! Confirmando a nossa sessão estratégica.\n\nSe surgir algum imprevisto, é só me avisar por aqui.',
  proposta:
    'Oi, {nome}! Enviei a proposta do Projeto de Posicionamento da KA | Inteligência para Marcas.\n\nQuer que eu te explique algum ponto?',
  cliente:
    'Oi, {nome}! Que alegria começar esse projeto com você.\n\nNos próximos dias te envio os primeiros passos.',
  agora_nao:
    'Oi, {nome}! Entendo que agora não é o momento.\n\nSigo te enviando conteúdos sobre marca, e quando fizer sentido, é só me chamar.',
}

export function mensagemDaEtapa(p: Pessoa, etapa: EtapaFunil, cfg: ConfigFunil): string {
  const modelo = (cfg.mensagens[etapa] ?? '').trim() || MENSAGENS_PADRAO[etapa]
  if (!modelo) return mensagemLead(p.principal)
  return preencherMensagem(modelo, p)
}

/** Troca {nome}, {negocio} e {resultado} pelos dados da pessoa. */
export function preencherMensagem(modelo: string, p: Pick<Pessoa, 'nome' | 'negocio' | 'valorReal' | 'valorPercebido'>): string {
  const nome = (p.nome || '').trim().split(/\s+/)[0] || ''
  const resultado =
    p.valorReal != null && p.valorPercebido != null
      ? `sua marca entrega ${p.valorReal}% e o cliente enxerga ${p.valorPercebido}%`
      : ''
  return modelo
    .replace(/\{nome\}/g, nome)
    .replace(/\{negocio\}/g, p.negocio || 'sua empresa')
    .replace(/\{resultado\}/g, resultado)
}

// ---- MailerLite (pela função de servidor; a chave nunca vem ao navegador) ----

export interface GrupoML {
  id: string
  nome: string
  ativos: number
  abertura: string
  cliques: string
}

export interface CampanhaML {
  id: string
  nome: string
  assunto: string
  enviada_em: string
  enviados: number
  abertura: string
  cliques: string
}

export class ErroML extends Error {
  constructor(
    msg: string,
    public codigo: 'login' | 'sem_chave' | 'outro' = 'outro',
  ) {
    super(msg)
  }
}

async function chamarML<T>(acao: string, dados: Record<string, unknown> = {}): Promise<T> {
  const u = auth.currentUser
  if (!u) throw new ErroML('Entre com o seu login para conectar o MailerLite.', 'login')
  const token = await u.getIdToken()
  const r = await fetch('/.netlify/functions/funil-mailerlite', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ acao, ...dados }),
  })
  const j = (await r.json().catch(() => ({}))) as { erro?: string; codigo?: string } & T
  if (!r.ok || j.erro) {
    const cod = j.codigo === 'sem_chave' ? 'sem_chave' : j.codigo === 'login' ? 'login' : 'outro'
    throw new ErroML(j.erro || `O servidor respondeu ${r.status}.`, cod)
  }
  return j
}

export const mailerlite = {
  grupos: () => chamarML<{ grupos: GrupoML[] }>('grupos').then((r) => r.grupos),
  campanhas: () => chamarML<{ campanhas: CampanhaML[] }>('campanhas').then((r) => r.campanhas),
  /** Põe a pessoa no grupo `para` (e tira do `de`, se vier). */
  mover: (email: string, nome: string, para: string | null, de: string | null) =>
    chamarML<{ ok: true }>('mover', { email, nome, para, de }),
}

/**
 * Pode ir para a lista de e-mails? Só com e-mail e sem recusa de
 * consentimento (LGPD). Quem não respondeu sobre consentimento (registros
 * antigos) passa; quem disse não, nunca.
 */
export function podeReceberEmail(p: Pessoa): boolean {
  return !!p.email && p.consentimento !== false
}
