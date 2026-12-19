// ============================================================================
// FUNIL KA — AUTOMAÇÕES (o lado do app).
//
// O motor que cumpre as automações roda no servidor, sozinho, a cada 5 min
// (netlify/lib/funil-motor.mjs). Aqui fica o que a tela precisa:
//
//  • funil_automacoes  — as automações que a KA monta (gatilho + passos);
//  • funil_execucoes   — cada pessoa dentro de uma automação (em que passo
//                        está, quando anda de novo, o histórico);
//  • funil_tarefas     — a lista "Hoje": mensagens de WhatsApp prontas e
//                        avisos que o motor deixou para a KA;
//  • funil_eventos     — tudo o que aconteceu com cada pessoa (linha do
//                        tempo). Os eventos com pendente = true são os que o
//                        motor ainda vai ler (novo lead, mudou de etapa).
// ============================================================================

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { auth, db } from './firebase'
import { ETAPAS, type EtapaFunil, type Pessoa } from './funil'

// ---- Tipos --------------------------------------------------------------------

export type Gatilho =
  | { tipo: 'novo_lead'; ferramenta: 'qualquer' | 'teste' | 'formulario' }
  | { tipo: 'entrou_etapa'; etapa: EtapaFunil }
  | { tipo: 'parado'; etapa: EtapaFunil; dias: number }

export type CondicaoSe = 'na_etapa' | 'fora_da_etapa' | 'tem_whatsapp' | 'tem_email' | 'aceitou_email'

export type Passo =
  | { id: string; tipo: 'esperar'; quantidade: number; unidade: 'minutos' | 'horas' | 'dias' }
  | { id: string; tipo: 'whatsapp'; mensagem: string }
  | { id: string; tipo: 'email_grupo'; grupo: string; grupo_nome: string }
  | { id: string; tipo: 'mover'; etapa: EtapaFunil }
  | { id: string; tipo: 'avisar'; texto: string }
  | { id: string; tipo: 'tag'; tag: string }
  | { id: string; tipo: 'condicao'; se: CondicaoSe; etapa?: EtapaFunil }

export type TipoPasso = Passo['tipo']

export interface Automacao {
  id: string
  nome: string
  ativa: boolean
  gatilho: Gatilho
  passos: Passo[]
  /** Sai da automação se a pessoa mudar de etapa no meio (padrão: sim). */
  parar_se_mudar_etapa: boolean
  /** A mesma pessoa pode passar de novo depois de terminar (padrão: não). */
  repetir: boolean
  criada_em?: string
  atualizada_em?: string
}

export interface Execucao {
  id: string
  automacao_id: string
  automacao_nome: string
  lead_ids: string[]
  nome: string
  status: 'ativa' | 'pausada' | 'concluida' | 'cancelada'
  passo: number
  proxima_em: string | null
  iniciada_em: string
  atualizada_em: string
  motivo?: string
  historico: { em: string; texto: string }[]
}

export interface Tarefa {
  id: string
  tipo: 'whatsapp' | 'aviso'
  mensagem: string
  lead_ids: string[]
  nome: string
  email?: string
  whatsapp?: string
  automacao_nome?: string
  criada_em: string
  feita: boolean
}

export interface EventoFunil {
  id: string
  tipo: string
  texto: string
  em: string
  origem?: string
}

export interface SinalMotor {
  ultima_execucao?: string
  ultima_origem?: string
  ultimo_resumo?: { eventos: number; entradas: number; saidas: number; execucoes: number; parados: number; erros: number }
}

// ---- Rótulos ------------------------------------------------------------------

export const TIPOS_PASSO: { valor: TipoPasso; rotulo: string; dica: string }[] = [
  { valor: 'esperar', rotulo: 'Esperar', dica: 'Dá um tempo antes do próximo passo.' },
  { valor: 'whatsapp', rotulo: 'WhatsApp pronto', dica: 'Deixa a mensagem escrita na lista Hoje para você só tocar e enviar.' },
  { valor: 'email_grupo', rotulo: 'E-mail (grupo do MailerLite)', dica: 'Põe a pessoa num grupo; a automação do grupo no MailerLite envia os e-mails.' },
  { valor: 'mover', rotulo: 'Mudar de etapa', dica: 'Move o cartão no quadro.' },
  { valor: 'avisar', rotulo: 'Me avisar', dica: 'Aparece na lista Hoje para você olhar.' },
  { valor: 'tag', rotulo: 'Pôr etiqueta', dica: 'Marca a pessoa (ex.: "quente", "evento").' },
  { valor: 'condicao', rotulo: 'Só continuar se…', dica: 'Se a resposta for não, a automação para aqui para essa pessoa.' },
]

export const CONDICOES: { valor: CondicaoSe; rotulo: string; comEtapa?: boolean }[] = [
  { valor: 'na_etapa', rotulo: 'ainda estiver na etapa', comEtapa: true },
  { valor: 'fora_da_etapa', rotulo: 'já tiver saído da etapa', comEtapa: true },
  { valor: 'tem_whatsapp', rotulo: 'tiver WhatsApp' },
  { valor: 'tem_email', rotulo: 'tiver e-mail' },
  { valor: 'aceitou_email', rotulo: 'tiver aceitado receber e-mails' },
]

const nomeEtapa = (e?: EtapaFunil) => ETAPAS.find((x) => x.valor === e)?.rotulo ?? ''

export function descreverGatilho(g: Gatilho): string {
  if (g.tipo === 'novo_lead')
    return g.ferramenta === 'teste'
      ? 'Quando alguém faz o teste do site'
      : g.ferramenta === 'formulario'
        ? 'Quando alguém preenche o formulário'
        : 'Quando alguém chega pelo site (teste ou formulário)'
  if (g.tipo === 'entrou_etapa') return `Quando a pessoa entra em "${nomeEtapa(g.etapa)}"`
  return `Quando a pessoa está parada em "${nomeEtapa(g.etapa)}" há ${g.dias} dias`
}

export function descreverPasso(p: Passo): string {
  switch (p.tipo) {
    case 'esperar':
      return `Esperar ${p.quantidade} ${p.unidade === 'minutos' ? (p.quantidade === 1 ? 'minuto' : 'minutos') : p.unidade === 'horas' ? (p.quantidade === 1 ? 'hora' : 'horas') : p.quantidade === 1 ? 'dia' : 'dias'}`
    case 'whatsapp':
      return 'WhatsApp pronto na lista Hoje'
    case 'email_grupo':
      return p.grupo ? `E-mail: entra no grupo "${p.grupo_nome || p.grupo}"` : 'E-mail: falta escolher o grupo'
    case 'mover':
      return `Mudar para "${nomeEtapa(p.etapa)}"`
    case 'avisar':
      return `Me avisar: ${p.texto || '…'}`
    case 'tag':
      return `Etiqueta "${p.tag || '…'}"`
    case 'condicao': {
      const c = CONDICOES.find((x) => x.valor === p.se)
      return `Só continuar se ${c?.rotulo ?? ''}${c?.comEtapa ? ` "${nomeEtapa(p.etapa)}"` : ''}`
    }
  }
}

export function novoId(): string {
  return Math.random().toString(36).slice(2, 10)
}

export function passoNovo(tipo: TipoPasso): Passo {
  const id = novoId()
  switch (tipo) {
    case 'esperar':
      return { id, tipo, quantidade: 1, unidade: 'dias' }
    case 'whatsapp':
      return { id, tipo, mensagem: 'Oi, {nome}! Tudo bem?\n\n' }
    case 'email_grupo':
      return { id, tipo, grupo: '', grupo_nome: '' }
    case 'mover':
      return { id, tipo, etapa: 'conversa' }
    case 'avisar':
      return { id, tipo, texto: '' }
    case 'tag':
      return { id, tipo, tag: '' }
    case 'condicao':
      return { id, tipo, se: 'na_etapa', etapa: 'entrou' }
  }
}

// ---- Modelos prontos ------------------------------------------------------------

export interface ModeloAutomacao {
  chave: string
  titulo: string
  resumo: string
  criar: () => Omit<Automacao, 'id'>
}

const base = { ativa: false, parar_se_mudar_etapa: true, repetir: false }

export const MODELOS: ModeloAutomacao[] = [
  {
    chave: 'boas_vindas',
    titulo: 'Boas-vindas de quem fez o teste',
    resumo: 'Mensagem no mesmo dia, lembrete em 2 dias e aviso para você se a pessoa não avançar.',
    criar: () => ({
      ...base,
      nome: 'Boas-vindas de quem fez o teste',
      gatilho: { tipo: 'novo_lead', ferramenta: 'teste' },
      passos: [
        {
          id: novoId(),
          tipo: 'whatsapp',
          mensagem:
            'Oi, {nome}! Aqui é da KA | Inteligência para Marcas.\n\nVi o resultado do seu teste: {resultado}. Essa diferença costuma custar caro em preço e em clientes.\n\nPosso te mostrar em 30 minutos o que eu faria primeiro na sua marca?',
        },
        { id: novoId(), tipo: 'esperar', quantidade: 2, unidade: 'dias' },
        { id: novoId(), tipo: 'condicao', se: 'na_etapa', etapa: 'entrou' },
        {
          id: novoId(),
          tipo: 'whatsapp',
          mensagem:
            'Oi, {nome}! Passando para saber se ficou alguma dúvida sobre o resultado do teste da sua marca.\n\nSe quiser, marcamos uma conversa rápida esta semana.',
        },
        { id: novoId(), tipo: 'esperar', quantidade: 3, unidade: 'dias' },
        { id: novoId(), tipo: 'condicao', se: 'na_etapa', etapa: 'entrou' },
        { id: novoId(), tipo: 'avisar', texto: 'Fez o teste há 5 dias e ainda não respondeu. Vale uma ligação ou mover para "Agora não".' },
      ],
      parar_se_mudar_etapa: true,
    }),
  },
  {
    chave: 'formulario',
    titulo: 'Quem preencheu o formulário',
    resumo: 'Quem pede o projeto é lead quente: aviso na hora e mensagem pronta para marcar a sessão.',
    criar: () => ({
      ...base,
      nome: 'Quem preencheu o formulário',
      gatilho: { tipo: 'novo_lead', ferramenta: 'formulario' },
      passos: [
        { id: novoId(), tipo: 'tag', tag: 'quente' },
        { id: novoId(), tipo: 'avisar', texto: 'Preencheu o formulário do Projeto de Posicionamento. Responder ainda hoje.' },
        {
          id: novoId(),
          tipo: 'whatsapp',
          mensagem:
            'Oi, {nome}! Recebi o seu formulário aqui na KA | Inteligência para Marcas.\n\nQue tal marcarmos a sessão estratégica para eu entender o momento da {negocio}? Me diga dois horários bons para você.',
        },
      ],
    }),
  },
  {
    chave: 'parado_conversa',
    titulo: 'Conversa que esfriou',
    resumo: 'Quem está "Em conversa" há 7 dias recebe uma mensagem pronta, e você é avisada.',
    criar: () => ({
      ...base,
      nome: 'Conversa que esfriou',
      gatilho: { tipo: 'parado', etapa: 'conversa', dias: 7 },
      passos: [
        {
          id: novoId(),
          tipo: 'whatsapp',
          mensagem:
            'Oi, {nome}! Fiquei pensando na nossa conversa sobre a {negocio}.\n\nAinda faz sentido olharmos com calma para a sua marca? Se agora não for o momento, tudo bem, é só me dizer.',
        },
        { id: novoId(), tipo: 'esperar', quantidade: 4, unidade: 'dias' },
        { id: novoId(), tipo: 'condicao', se: 'na_etapa', etapa: 'conversa' },
        { id: novoId(), tipo: 'avisar', texto: 'Conversa parada há 11 dias. Decidir: insistir ou mover para "Agora não".' },
      ],
    }),
  },
  {
    chave: 'proposta',
    titulo: 'Proposta sem resposta',
    resumo: 'Acompanhamento em 3 e 7 dias depois da proposta, sem você precisar lembrar.',
    criar: () => ({
      ...base,
      nome: 'Proposta sem resposta',
      gatilho: { tipo: 'entrou_etapa', etapa: 'proposta' },
      passos: [
        { id: novoId(), tipo: 'esperar', quantidade: 3, unidade: 'dias' },
        { id: novoId(), tipo: 'condicao', se: 'na_etapa', etapa: 'proposta' },
        {
          id: novoId(),
          tipo: 'whatsapp',
          mensagem: 'Oi, {nome}! Conseguiu olhar a proposta da KA | Inteligência para Marcas?\n\nSe quiser, te explico algum ponto numa ligação rápida.',
        },
        { id: novoId(), tipo: 'esperar', quantidade: 4, unidade: 'dias' },
        { id: novoId(), tipo: 'condicao', se: 'na_etapa', etapa: 'proposta' },
        { id: novoId(), tipo: 'avisar', texto: 'Proposta enviada há 7 dias, ainda sem resposta.' },
      ],
    }),
  },
  {
    chave: 'em_branco',
    titulo: 'Começar do zero',
    resumo: 'Você escolhe o gatilho e os passos.',
    criar: () => ({ ...base, nome: 'Nova automação', gatilho: { tipo: 'novo_lead', ferramenta: 'qualquer' }, passos: [] }),
  },
]

// ---- Automações ------------------------------------------------------------------

const COL_AUTO = 'funil_automacoes'

function normalizarAutomacao(id: string, d: Partial<Automacao>): Automacao {
  return {
    id,
    nome: d.nome || 'Automação',
    ativa: !!d.ativa,
    gatilho: d.gatilho ?? { tipo: 'novo_lead', ferramenta: 'qualquer' },
    passos: Array.isArray(d.passos) ? d.passos : [],
    parar_se_mudar_etapa: d.parar_se_mudar_etapa ?? true,
    repetir: !!d.repetir,
    criada_em: d.criada_em,
    atualizada_em: d.atualizada_em,
  }
}

export async function listarAutomacoes(): Promise<Automacao[]> {
  const s = await getDocs(collection(db, COL_AUTO))
  return s.docs
    .map((d) => normalizarAutomacao(d.id, d.data() as Partial<Automacao>))
    .sort((a, b) => ((a.criada_em ?? '') > (b.criada_em ?? '') ? 1 : -1))
}

/** Grava a automação. Devolve o id (novo, se ainda não tinha). */
export async function salvarAutomacao(a: Omit<Automacao, 'id'> & { id?: string }): Promise<string> {
  const agora = new Date().toISOString()
  const { id, ...dados } = a
  const limpo = JSON.parse(JSON.stringify({ ...dados, atualizada_em: agora })) as Record<string, unknown>
  if (id) {
    await setDoc(doc(db, COL_AUTO, id), limpo, { merge: true })
    return id
  }
  const r = await addDoc(collection(db, COL_AUTO), { ...limpo, criada_em: agora })
  return r.id
}

/**
 * Liga ou desliga. Desligar PAUSA quem está dentro (guarda o passo); ligar de
 * novo faz essas pessoas continuarem de onde pararam.
 */
export async function ligarAutomacao(a: Automacao, ligar: boolean): Promise<number> {
  await updateDoc(doc(db, COL_AUTO, a.id), { ativa: ligar, atualizada_em: new Date().toISOString() })
  const s = await getDocs(query(collection(db, COL_EXEC), where('automacao_id', '==', a.id)))
  const agora = new Date().toISOString()
  const alvo = s.docs.filter((d) => (ligar ? d.data().status === 'pausada' : d.data().status === 'ativa'))
  await Promise.all(
    alvo.map((d) =>
      updateDoc(d.ref, ligar ? { status: 'ativa', proxima_em: agora } : { status: 'pausada', proxima_em: null }),
    ),
  )
  return alvo.length
}

/** Apaga a automação e encerra quem estava dentro dela. */
export async function excluirAutomacao(a: Automacao): Promise<void> {
  const s = await getDocs(query(collection(db, COL_EXEC), where('automacao_id', '==', a.id)))
  await Promise.all(
    s.docs
      .filter((d) => ['ativa', 'pausada'].includes(d.data().status))
      .map((d) => updateDoc(d.ref, { status: 'cancelada', proxima_em: null, motivo: 'A automação foi apagada' })),
  )
  await deleteDoc(doc(db, COL_AUTO, a.id))
}

// ---- Execuções ---------------------------------------------------------------

const COL_EXEC = 'funil_execucoes'

/** Quem está dentro das automações agora (ativas e pausadas). */
export async function listarExecucoesAbertas(): Promise<Execucao[]> {
  const [a, p] = await Promise.all([
    getDocs(query(collection(db, COL_EXEC), where('status', '==', 'ativa'))),
    getDocs(query(collection(db, COL_EXEC), where('status', '==', 'pausada'))),
  ])
  return [...a.docs, ...p.docs].map((d) => ({ id: d.id, ...(d.data() as Omit<Execucao, 'id'>) }))
}

/** O que o motor fez por último (para a lista "Atividade recente"). */
export async function listarAtividade(n = 25): Promise<Execucao[]> {
  const s = await getDocs(query(collection(db, COL_EXEC), orderBy('atualizada_em', 'desc'), limit(n)))
  return s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Execucao, 'id'>) }))
}

// ---- Tarefas (lista Hoje) -----------------------------------------------------------

const COL_TAREFA = 'funil_tarefas'

export async function listarTarefas(): Promise<Tarefa[]> {
  const s = await getDocs(query(collection(db, COL_TAREFA), where('feita', '==', false)))
  return s.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<Tarefa, 'id'>) }))
    .sort((a, b) => (a.criada_em > b.criada_em ? 1 : -1))
}

export async function concluirTarefa(t: Tarefa, como: 'enviada' | 'pulada' | 'vista'): Promise<void> {
  const em = new Date().toISOString()
  await updateDoc(doc(db, COL_TAREFA, t.id), { feita: true, feita_em: em, resultado: como })
  if (t.tipo === 'whatsapp') {
    await registrarEvento(
      { ids: t.lead_ids, nome: t.nome, email: t.email ?? '', whatsapp: t.whatsapp ?? '' },
      'whatsapp',
      como === 'enviada' ? 'Você abriu o WhatsApp com a mensagem pronta' : 'Mensagem de WhatsApp pulada',
    )
  }
}

// ---- Eventos e linha do tempo --------------------------------------------------------

const COL_EVENTO = 'funil_eventos'

type QuemEvento = Pick<Pessoa, 'ids' | 'nome' | 'email' | 'whatsapp'>

/** Grava um acontecimento na linha do tempo (pendente = o motor ainda vai ler). */
export async function registrarEvento(
  p: QuemEvento,
  tipo: string,
  texto: string,
  extra: Record<string, unknown> = {},
  pendente = false,
): Promise<void> {
  await addDoc(collection(db, COL_EVENTO), {
    tipo,
    texto,
    em: new Date().toISOString(),
    pendente,
    origem: 'estudio',
    lead_ids: p.ids,
    nome: p.nome || '',
    email: (p.email || '').toLowerCase(),
    whatsapp: p.whatsapp || '',
    ...extra,
  })
}

export async function eventosDaPessoa(p: Pessoa): Promise<EventoFunil[]> {
  if (!p.ids.length) return []
  const s = await getDocs(query(collection(db, COL_EVENTO), where('lead_ids', 'array-contains-any', p.ids.slice(0, 30))))
  return s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventoFunil, 'id'>) }))
}

// ---- Motor ---------------------------------------------------------------------------

export async function lerSinalMotor(): Promise<SinalMotor | null> {
  const s = await getDoc(doc(db, 'funil_config', 'motor'))
  return s.exists() ? (s.data() as SinalMotor) : null
}

/** Roda uma rodada do motor agora (só com login da KA). */
export async function rodarMotorAgora(): Promise<NonNullable<SinalMotor['ultimo_resumo']>> {
  const u = auth.currentUser
  if (!u) throw new Error('Entre com o seu login (Google) para rodar o motor agora.')
  const r = await fetch('/.netlify/functions/funil-motor-agora', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await u.getIdToken()}` },
    body: '{}',
  })
  const j = (await r.json().catch(() => ({}))) as { erro?: string; resumo?: SinalMotor['ultimo_resumo'] }
  if (!r.ok || j.erro || !j.resumo) throw new Error(j.erro || `O servidor respondeu ${r.status}.`)
  return j.resumo
}
