// ============================================================================
// MOTOR DO FUNIL KA — o "piloto automático" das automações.
//
// Roda no servidor (Netlify), sozinho, a cada 5 minutos (funil-motor.mjs) e
// também quando a KA toca em "Rodar agora" (funil-motor-agora.mjs). Mesmo com
// o Estúdio fechado, ele:
//
//  1) lê os EVENTOS novos (coleção `funil_eventos`, campo pendente = true):
//     "novo lead" (gravado pela função salvar-lead do site) e "mudou de
//     etapa" (gravado pelo quadro do Estúdio ou pelo próprio motor). Para
//     cada um, põe a pessoa nas automações ligadas cujo gatilho combina e
//     tira das automações que pedem "parar se a pessoa mudar de etapa";
//  2) uma vez por dia (9h de Brasília), procura quem está PARADO numa etapa
//     há X dias e põe nas automações com esse gatilho;
//  3) anda com as EXECUÇÕES vencidas (`funil_execucoes`, proxima_em <= agora):
//     cumpre os passos (WhatsApp pronto na lista Hoje, grupo do MailerLite,
//     mudar etapa, etiqueta, aviso para a KA, condição) até a próxima espera.
//
// Tudo o que ele faz vira uma linha na LINHA DO TEMPO da pessoa (eventos com
// pendente = false).
//
// Custo no Firestore (plano grátis: 50 mil leituras e 20 mil gravações por
// dia): sem nada para fazer, cada rodada lê 2 consultas e grava 1 documento
// (o "último sinal" do motor) — cerca de 600 leituras e 300 gravações por dia.
//
// Acesso ao Firestore pela API REST, sem chave, como a salvar-lead do site:
// funciona enquanto as Regras estão no MODO TESTE. Ao passar para o modo
// produção, o motor precisa de uma conta de serviço (ver CLAUDE.md).
// ============================================================================

const PROJETO = process.env.FIRESTORE_PROJECT || 'estudio-de-marcas-ka'
const CHAVE_FS = process.env.FIRESTORE_API_KEY || ''
const RAIZ = `projects/${PROJETO}/databases/(default)/documents`
const BASE = `https://firestore.googleapis.com/v1/${RAIZ}`
const ML = 'https://connect.mailerlite.com/api'

const MAX_EVENTOS = 30
const MAX_EXECUCOES = 25
const MAX_PASSOS_POR_VEZ = 25
const HISTORICO_MAX = 40

const ETAPAS = {
  entrou: 'Entrou',
  conversa: 'Em conversa',
  sessao: 'Sessão marcada',
  proposta: 'Proposta enviada',
  cliente: 'Virou cliente',
  agora_nao: 'Agora não',
}

// ---- Firestore REST -----------------------------------------------------------

function valor(v) {
  if (v === null || v === undefined) return { nullValue: null }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }
  if (Array.isArray(v)) return { arrayValue: { values: v.map(valor) } }
  if (typeof v === 'object') return { mapValue: { fields: campos(v) } }
  return { stringValue: String(v) }
}
function campos(obj) {
  const out = {}
  for (const k of Object.keys(obj)) if (obj[k] !== undefined) out[k] = valor(obj[k])
  return out
}
function lerValor(v) {
  if (!v) return null
  if ('stringValue' in v) return v.stringValue
  if ('integerValue' in v) return Number(v.integerValue)
  if ('doubleValue' in v) return v.doubleValue
  if ('booleanValue' in v) return v.booleanValue
  if ('timestampValue' in v) return v.timestampValue
  if ('nullValue' in v) return null
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(lerValor)
  if ('mapValue' in v) return lerCampos(v.mapValue.fields || {})
  return null
}
function lerCampos(fields) {
  const o = {}
  for (const k of Object.keys(fields || {})) o[k] = lerValor(fields[k])
  return o
}
function lerDocumento(d) {
  if (!d || !d.name) return null
  return { id: d.name.split('/').pop(), ...lerCampos(d.fields) }
}
const comChave = (url) => (CHAVE_FS ? url + (url.includes('?') ? '&' : '?') + 'key=' + CHAVE_FS : url)

async function fs(caminho, opcoes = {}) {
  const r = await fetch(comChave(caminho.startsWith('http') ? caminho : BASE + caminho), {
    ...opcoes,
    headers: { 'Content-Type': 'application/json' },
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) {
    const err = new Error(`Firestore ${r.status}: ${(j.error && j.error.message) || ''}`.slice(0, 300))
    err.status = r.status
    throw err
  }
  return j
}

async function consultar(colecao, where, { limite = 50, ordem } = {}) {
  const structuredQuery = { from: [{ collectionId: colecao }], limit: limite }
  if (where) structuredQuery.where = where
  if (ordem) structuredQuery.orderBy = ordem
  const linhas = await fs(':runQuery', { method: 'POST', body: JSON.stringify({ structuredQuery }) })
  return (Array.isArray(linhas) ? linhas : []).map((l) => lerDocumento(l.document)).filter(Boolean)
}
const filtro = (campo, op, v) => ({ fieldFilter: { field: { fieldPath: campo }, op, value: valor(v) } })

async function lerDoc(colecao, id) {
  try {
    return lerDocumento(await fs(`/${colecao}/${encodeURIComponent(id)}`))
  } catch (e) {
    if (e.status === 404) return null
    throw e
  }
}
async function lerVarios(colecao, ids) {
  if (!ids.length) return []
  const j = await fs(`https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)/documents:batchGet`, {
    method: 'POST',
    body: JSON.stringify({ documents: ids.map((id) => `${RAIZ}/${colecao}/${id}`) }),
  })
  return (Array.isArray(j) ? j : []).map((x) => lerDocumento(x.found)).filter(Boolean)
}
async function criar(colecao, dados, id) {
  const url = `/${colecao}${id ? `?documentId=${encodeURIComponent(id)}` : ''}`
  return lerDocumento(await fs(url, { method: 'POST', body: JSON.stringify({ fields: campos(dados) }) }))
}
async function atualizar(colecao, id, dados) {
  const mascara = Object.keys(dados)
    .map((k) => 'updateMask.fieldPaths=' + encodeURIComponent(k))
    .join('&')
  await fs(`/${colecao}/${encodeURIComponent(id)}?${mascara}&currentDocument.exists=true`, {
    method: 'PATCH',
    body: JSON.stringify({ fields: campos(dados) }),
  })
}
/** Atualiza vários leads de uma vez; `acrescentar` junta itens a listas sem repetir. */
async function atualizarLeads(ids, dados, acrescentar = {}) {
  if (!ids.length) return
  const writes = ids.map((id) => ({
    update: { name: `${RAIZ}/leads/${id}`, fields: campos(dados) },
    updateMask: { fieldPaths: Object.keys(dados) },
    updateTransforms: Object.keys(acrescentar).map((k) => ({
      fieldPath: k,
      appendMissingElements: { values: acrescentar[k].map(valor) },
    })),
    currentDocument: { exists: true },
  }))
  await fs(`https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)/documents:commit`, {
    method: 'POST',
    body: JSON.stringify({ writes }),
  })
}

// ---- Pessoas e etapas ---------------------------------------------------------

const digitos = (v) => String(v || '').replace(/\D/g, '')
const ehNewsletter = (l) => /mailerlite|newsletter/i.test(`${l.ferramenta || ''} ${l.origem || ''}`)
const ehFormulario = (l) => /posicionamento/i.test(`${l.ferramenta || ''} ${l.origem || ''}`)
const ultimaAtividade = (l) => l.ultimo_teste_em || l.criado_em || ''

/** Chave estável da pessoa: e-mail, senão WhatsApp, senão o id do registro. */
export function chavePessoa({ email, whatsapp, lead_ids }) {
  const e = String(email || '').trim().toLowerCase()
  if (e) return 'e_' + e.replace(/[^a-z0-9@._+-]/g, '')
  const w = digitos(whatsapp)
  if (w.length >= 10) return 'w_' + w.slice(-11)
  return 'l_' + String((lead_ids || [])[0] || 'sem')
}

function etapaDoRegistro(l) {
  if (l.funil_etapa && ETAPAS[l.funil_etapa]) return l.funil_etapa
  if (l.status === 'sem_interesse') return 'agora_nao'
  if (l.status === 'contatado' || l.status === 'inscrito') return 'conversa'
  return 'entrou'
}

/** Junta os registros de uma pessoa (mesma regra da tela). */
function resumoPessoa(regs) {
  const g = regs.filter((l) => !l.excluido_em && !ehNewsletter(l))
  if (!g.length) return null
  g.sort((a, b) => (ultimaAtividade(b) > ultimaAtividade(a) ? 1 : -1))
  const movidos = g.filter((l) => l.funil_movido_em).sort((a, b) => (b.funil_movido_em > a.funil_movido_em ? 1 : -1))
  let etapa
  let desde
  if (movidos.length) {
    etapa = etapaDoRegistro(movidos[0])
    desde = movidos[0].funil_movido_em
  } else {
    const ded = g.map(etapaDoRegistro)
    etapa = ded.includes('conversa') ? 'conversa' : ded.every((e) => e === 'agora_nao') ? 'agora_nao' : 'entrou'
    desde = ultimaAtividade(g[0])
  }
  const consent = g.map((l) => l.consentimento).filter((c) => typeof c === 'boolean')
  return {
    lead_ids: g.map((l) => l.id),
    nome: g.map((l) => (l.nome || '').trim()).find(Boolean) || '',
    email: (g.map((l) => l.email).find(Boolean) || '').trim().toLowerCase(),
    whatsapp: g.map((l) => l.whatsapp).find(Boolean) || '',
    etapa,
    desde,
    status: g[0].status || null,
    consentimento: consent.length ? consent.some(Boolean) : null,
    tags: Array.from(new Set(g.flatMap((l) => (Array.isArray(l.tags) ? l.tags : [])))),
  }
}

/** Acha todos os registros da pessoa (o teste e o formulário são registros separados). */
async function registrosDaPessoa({ lead_ids = [], email, whatsapp }) {
  const porId = new Map()
  for (const l of await lerVarios('leads', lead_ids)) porId.set(l.id, l)
  const e = String(email || '').trim().toLowerCase()
  if (e) for (const l of await consultar('leads', filtro('email', 'EQUAL', e), { limite: 20 })) porId.set(l.id, l)
  const w = digitos(whatsapp)
  if (w.length >= 10)
    for (const l of await consultar('leads', filtro('whatsapp_digitos', 'EQUAL', w), { limite: 20 })) porId.set(l.id, l)
  return Array.from(porId.values())
}

// ---- Registro na linha do tempo ------------------------------------------------

async function registrar(pessoa, tipo, texto, extra = {}) {
  try {
    await criar('funil_eventos', {
      tipo,
      texto,
      em: new Date().toISOString(),
      pendente: false,
      origem: 'motor',
      lead_ids: pessoa.lead_ids || [],
      nome: pessoa.nome || '',
      email: pessoa.email || '',
      ...extra,
    })
  } catch (e) {
    console.error('[motor] registrar', String(e))
  }
}

// ---- MailerLite ---------------------------------------------------------------

async function ml(caminho, opcoes = {}) {
  const chave = process.env.MAILERLITE_API_KEY
  if (!chave) {
    const err = new Error('A chave do MailerLite ainda não está no Netlify.')
    err.semChave = true
    throw err
  }
  const r = await fetch(ML + caminho, {
    ...opcoes,
    headers: { Authorization: `Bearer ${chave}`, Accept: 'application/json', 'Content-Type': 'application/json' },
  })
  if (r.status === 204) return {}
  const j = await r.json().catch(() => ({}))
  if (!r.ok) {
    const err = new Error((j && j.message) || `MailerLite respondeu ${r.status}.`)
    err.status = r.status
    throw err
  }
  return j
}
async function mlColocarNoGrupo(email, nome, grupo, tirarDe) {
  const corpo = { email, fields: { name: String(nome || '').slice(0, 120) } }
  if (grupo) corpo.groups = [grupo]
  const j = await ml('/subscribers', { method: 'POST', body: JSON.stringify(corpo) })
  const id = j && j.data && j.data.id
  if (tirarDe && id && tirarDe !== grupo) {
    try {
      await ml(`/subscribers/${id}/groups/${tirarDe}`, { method: 'DELETE' })
    } catch (e) {
      if (e.status !== 404) throw e
    }
  }
}

// ---- Gatilhos ---------------------------------------------------------------

function combinaGatilho(auto, ev) {
  const g = auto.gatilho || {}
  if (ev.tipo === 'novo_lead' && g.tipo === 'novo_lead') {
    const f = g.ferramenta || 'qualquer'
    if (f === 'qualquer') return true
    return f === (ehFormulario(ev) ? 'formulario' : 'teste')
  }
  if (ev.tipo === 'etapa' && g.tipo === 'entrou_etapa') return g.etapa === ev.etapa
  return false
}

function descreverGatilho(g = {}) {
  if (g.tipo === 'novo_lead')
    return g.ferramenta === 'teste'
      ? 'fez o teste do site'
      : g.ferramenta === 'formulario'
        ? 'preencheu o formulário'
        : 'chegou pelo site'
  if (g.tipo === 'entrou_etapa') return `entrou em "${ETAPAS[g.etapa] || g.etapa}"`
  if (g.tipo === 'parado') return `parada em "${ETAPAS[g.etapa] || g.etapa}" há ${g.dias} dias`
  return 'gatilho'
}

/** Põe a pessoa na automação. Devolve true se entrou agora. */
async function inscrever(auto, pessoa, motivo) {
  const chave = chavePessoa(pessoa)
  const id = `${auto.id}__${chave}`.slice(0, 1400)
  const agora = new Date().toISOString()
  const exec = {
    automacao_id: auto.id,
    automacao_nome: auto.nome || 'Automação',
    chave,
    lead_ids: pessoa.lead_ids,
    nome: pessoa.nome || '',
    email: pessoa.email || '',
    whatsapp: pessoa.whatsapp || '',
    status: 'ativa',
    passo: 0,
    proxima_em: agora,
    iniciada_em: agora,
    atualizada_em: agora,
    motivo: '',
    historico: [{ em: agora, texto: `Entrou: ${motivo}` }],
  }
  try {
    await criar('funil_execucoes', exec, id)
  } catch (e) {
    if (e.status !== 409) throw e
    // Já passou por esta automação. Só entra de novo se ela permitir repetir
    // e a vez anterior já tiver terminado.
    if (!auto.repetir) return false
    const antes = await lerDoc('funil_execucoes', id)
    if (!antes || antes.status === 'ativa' || antes.status === 'pausada') return false
    await atualizar('funil_execucoes', id, exec)
  }
  await registrar(pessoa, 'automacao', `Entrou na automação "${exec.automacao_nome}"`, { automacao_id: auto.id })
  return true
}

/** Quando a pessoa muda de etapa: encerra as automações que pedem para parar. */
async function aplicarSaida(ev, automacoes) {
  if (!ev.lead_ids || !ev.lead_ids.length) return 0
  const ativas = (
    await consultar('funil_execucoes', filtro('lead_ids', 'ARRAY_CONTAINS_ANY', ev.lead_ids.slice(0, 30)), { limite: 50 })
  ).filter((x) => x.status === 'ativa' || x.status === 'pausada')
  let n = 0
  for (const x of ativas) {
    if (ev.execucao_id && ev.execucao_id === x.id) continue // foi ela mesma que moveu
    const auto = automacoes.get(x.automacao_id)
    if (auto && auto.parar_se_mudar_etapa === false) continue
    if (auto && auto.gatilho && auto.gatilho.tipo === 'entrou_etapa' && auto.gatilho.etapa === ev.etapa) continue
    const agora = new Date().toISOString()
    const motivo = `Saiu porque mudou para "${ETAPAS[ev.etapa] || ev.etapa}"`
    await atualizar('funil_execucoes', x.id, {
      status: 'cancelada',
      proxima_em: null,
      motivo,
      atualizada_em: agora,
      historico: [...(x.historico || []), { em: agora, texto: motivo }].slice(-HISTORICO_MAX),
    })
    n++
  }
  return n
}

// ---- Passos -------------------------------------------------------------------

function avaliarCondicao(passo, p) {
  switch (passo.se) {
    case 'na_etapa':
      return p.etapa === passo.etapa
    case 'fora_da_etapa':
      return p.etapa !== passo.etapa
    case 'tem_whatsapp':
      return digitos(p.whatsapp).length >= 10
    case 'tem_email':
      return !!p.email
    case 'aceitou_email':
      return !!p.email && p.consentimento !== false
    default:
      return true
  }
}
function descreverCondicao(passo) {
  switch (passo.se) {
    case 'na_etapa':
      return `ainda está em "${ETAPAS[passo.etapa] || passo.etapa}"`
    case 'fora_da_etapa':
      return `já saiu de "${ETAPAS[passo.etapa] || passo.etapa}"`
    case 'tem_whatsapp':
      return 'tem WhatsApp'
    case 'tem_email':
      return 'tem e-mail'
    case 'aceitou_email':
      return 'aceitou receber e-mails'
    default:
      return 'condição'
  }
}

/**
 * Cumpre os passos da execução a partir de onde parou, até uma espera ou o
 * fim. Devolve o que gravar na execução.
 */
async function andar(exec, auto, ctx) {
  const passos = Array.isArray(auto.passos) ? auto.passos : []
  const hist = [...(exec.historico || [])]
  const nota = (texto) => hist.push({ em: new Date().toISOString(), texto })
  let i = exec.passo || 0
  let pessoa = resumoPessoa(await registrosDaPessoa(exec)) || {
    lead_ids: exec.lead_ids || [],
    nome: exec.nome,
    email: exec.email,
    whatsapp: exec.whatsapp,
    etapa: 'entrou',
    consentimento: null,
    tags: [],
  }
  let fim = null
  let proxima = null

  for (let guarda = 0; guarda < MAX_PASSOS_POR_VEZ && i < passos.length; guarda++) {
    const passo = passos[i] || {}
    i++
    if (passo.tipo === 'esperar') {
      const q = Math.max(1, Number(passo.quantidade) || 1)
      const ms = q * (passo.unidade === 'horas' ? 3600e3 : passo.unidade === 'minutos' ? 60e3 : 86400e3)
      proxima = new Date(Date.now() + ms).toISOString()
      nota(`Esperando ${q} ${({ minutos: q === 1 ? 'minuto' : 'minutos', horas: q === 1 ? 'hora' : 'horas', dias: q === 1 ? 'dia' : 'dias' })[passo.unidade] || 'dias'}`)
      break
    }
    if (passo.tipo === 'condicao') {
      if (!avaliarCondicao(passo, pessoa)) {
        fim = { status: 'concluida', motivo: `Parou: a pessoa não ${descreverCondicao(passo)}` }
        nota(fim.motivo)
        break
      }
      nota(`Seguiu: ${descreverCondicao(passo)}`)
      continue
    }
    try {
      await executarAcao(passo, pessoa, exec, auto, ctx, nota)
      if (passo.tipo === 'mover' || passo.tipo === 'tag') {
        pessoa = resumoPessoa(await registrosDaPessoa(exec)) || pessoa
      }
    } catch (e) {
      ctx.erros++
      nota(`Não deu certo (${passo.tipo}): ${e instanceof Error ? e.message : String(e)}`.slice(0, 300))
    }
  }
  if (!fim && !proxima && i >= passos.length) {
    fim = { status: 'concluida', motivo: 'Terminou todos os passos' }
    nota(fim.motivo)
  }
  const agora = new Date().toISOString()
  return {
    passo: i,
    status: fim ? fim.status : 'ativa',
    motivo: fim ? fim.motivo : '',
    // Sem espera e sem fim (atingiu o limite de passos): continua na próxima rodada.
    proxima_em: fim ? null : proxima || agora,
    atualizada_em: agora,
    lead_ids: pessoa.lead_ids && pessoa.lead_ids.length ? pessoa.lead_ids : exec.lead_ids,
    historico: hist.slice(-HISTORICO_MAX),
  }
}

async function executarAcao(passo, pessoa, exec, auto, ctx, nota) {
  const agora = new Date().toISOString()
  const base = {
    lead_ids: pessoa.lead_ids,
    nome: pessoa.nome || exec.nome || '',
    email: pessoa.email || '',
    whatsapp: pessoa.whatsapp || '',
    automacao_id: auto.id,
    automacao_nome: auto.nome || '',
    execucao_id: exec.id,
    criada_em: agora,
    feita: false,
  }
  switch (passo.tipo) {
    case 'whatsapp': {
      if (digitos(pessoa.whatsapp).length < 10) {
        nota('WhatsApp pulado: a pessoa não deixou número')
        return
      }
      await criar('funil_tarefas', { ...base, tipo: 'whatsapp', mensagem: String(passo.mensagem || '').slice(0, 2000) })
      await registrar(pessoa, 'whatsapp', 'Mensagem de WhatsApp pronta na lista Hoje', { automacao_id: auto.id })
      nota('WhatsApp pronto na lista Hoje')
      return
    }
    case 'avisar': {
      const texto = String(passo.texto || '').slice(0, 500) || 'Olhar esta pessoa'
      await criar('funil_tarefas', { ...base, tipo: 'aviso', mensagem: texto })
      nota(`Aviso para você: ${texto}`)
      return
    }
    case 'email_grupo': {
      if (!pessoa.email) {
        nota('E-mail pulado: a pessoa não deixou e-mail')
        return
      }
      if (pessoa.consentimento === false) {
        nota('E-mail pulado: a pessoa não aceitou receber e-mails')
        return
      }
      if (!/^\d{1,30}$/.test(String(passo.grupo || ''))) {
        nota('E-mail pulado: escolha o grupo do MailerLite neste passo')
        return
      }
      await mlColocarNoGrupo(pessoa.email, pessoa.nome, String(passo.grupo), null)
      const nomeGrupo = passo.grupo_nome || 'grupo do MailerLite'
      await registrar(pessoa, 'email', `Entrou no grupo "${nomeGrupo}" do MailerLite`, { automacao_id: auto.id })
      nota(`Entrou no grupo "${nomeGrupo}" do MailerLite`)
      return
    }
    case 'mover': {
      const para = passo.etapa
      if (!ETAPAS[para] || para === pessoa.etapa) {
        nota(`Já estava em "${ETAPAS[para] || para}"`)
        return
      }
      const de = pessoa.etapa
      const status =
        para === 'agora_nao' ? 'sem_interesse' : para === 'entrou' || pessoa.status === 'inscrito' ? undefined : 'contatado'
      await atualizarLeads(
        pessoa.lead_ids,
        { funil_etapa: para, funil_movido_em: agora, atualizado_em: agora, ...(status ? { status } : {}) },
        { funil_historico: [{ etapa: para, em: agora }] },
      )
      // Mesmo comportamento do quadro: a etapa nova pode ter um grupo no MailerLite.
      const cfg = await ctx.config()
      const gPara = (cfg.grupos || {})[para] || null
      const gDe = cfg.tirarDoAnterior !== false ? (cfg.grupos || {})[de] || null : null
      if ((gPara || gDe) && pessoa.email && pessoa.consentimento !== false) {
        try {
          await mlColocarNoGrupo(pessoa.email, pessoa.nome, gPara, gDe)
        } catch (e) {
          nota(`MailerLite não atualizou: ${e.message}`)
        }
      }
      // Vira evento: outras automações podem começar com "entrou na etapa".
      await criar('funil_eventos', {
        tipo: 'etapa',
        etapa: para,
        de,
        texto: `Foi para "${ETAPAS[para]}" pela automação "${auto.nome || ''}"`,
        em: agora,
        pendente: true,
        origem: 'motor',
        execucao_id: exec.id,
        lead_ids: pessoa.lead_ids,
        nome: pessoa.nome || '',
        email: pessoa.email || '',
        whatsapp: pessoa.whatsapp || '',
      })
      nota(`Foi para "${ETAPAS[para]}"`)
      return
    }
    case 'tag': {
      const tag = String(passo.tag || '')
        .trim()
        .toLowerCase()
        .slice(0, 40)
      if (!tag) return
      await atualizarLeads(pessoa.lead_ids, { atualizado_em: agora }, { tags: [tag] })
      await registrar(pessoa, 'tag', `Ganhou a etiqueta "${tag}"`, { automacao_id: auto.id })
      nota(`Ganhou a etiqueta "${tag}"`)
      return
    }
    default:
      nota(`Passo desconhecido: ${passo.tipo}`)
  }
}

// ---- Rodada -----------------------------------------------------------------

/**
 * Uma rodada do motor. `forcarDiario` roda a busca de parados fora do horário
 * (botão "Rodar agora").
 */
export async function rodarMotor({ forcarDiario = false, origem = 'agenda' } = {}) {
  const inicio = Date.now()
  const agora = new Date()
  const resumo = { eventos: 0, entradas: 0, saidas: 0, execucoes: 0, parados: 0, erros: 0, avisos: [] }

  let cacheAutos = null
  const automacoes = async () => {
    if (!cacheAutos) {
      const lista = await consultar('funil_automacoes', null, { limite: 200 })
      cacheAutos = new Map(lista.map((a) => [a.id, a]))
    }
    return cacheAutos
  }
  let cacheCfg = null
  const ctx = {
    erros: 0,
    config: async () => (cacheCfg ??= (await lerDoc('funil_config', 'ka')) || {}),
  }

  // 1) Eventos novos
  const eventos = await consultar('funil_eventos', filtro('pendente', 'EQUAL', true), { limite: MAX_EVENTOS })
  for (const ev of eventos) {
    try {
      const autos = await automacoes()
      if (ev.tipo === 'etapa') resumo.saidas += await aplicarSaida(ev, autos)
      const alvo = Array.from(autos.values()).filter((a) => a.ativa && combinaGatilho(a, ev))
      if (alvo.length) {
        const pessoa = resumoPessoa(await registrosDaPessoa(ev)) || {
          lead_ids: ev.lead_ids || [],
          nome: ev.nome || '',
          email: ev.email || '',
          whatsapp: ev.whatsapp || '',
        }
        for (const a of alvo) if (await inscrever(a, pessoa, descreverGatilho(a.gatilho))) resumo.entradas++
      }
    } catch (e) {
      resumo.erros++
      console.error('[motor] evento', ev.id, String(e))
    }
    await atualizar('funil_eventos', ev.id, { pendente: false, processado_em: new Date().toISOString() }).catch(() => {})
    resumo.eventos++
  }

  // 2) Parados há X dias — uma vez por dia, às 9h de Brasília (12h UTC).
  const horaDoDiario = agora.getUTCHours() === 12 && agora.getUTCMinutes() < 5
  if (forcarDiario || horaDoDiario) {
    try {
      const autos = Array.from((await automacoes()).values()).filter((a) => a.ativa && a.gatilho && a.gatilho.tipo === 'parado')
      if (autos.length) {
        const leads = await consultar('leads', null, { limite: 2000 })
        for (const pessoa of agruparPessoas(leads)) {
          for (const a of autos) {
            const dias = Math.max(1, Number(a.gatilho.dias) || 7)
            const parado = (Date.now() - new Date(pessoa.desde).getTime()) / 86400000
            if (pessoa.etapa === a.gatilho.etapa && parado >= dias) {
              if (await inscrever(a, pessoa, descreverGatilho(a.gatilho))) resumo.parados++
            }
          }
        }
      }
    } catch (e) {
      resumo.erros++
      console.error('[motor] parados', String(e))
    }
  }

  // 3) Execuções vencidas
  const vencidas = await consultar('funil_execucoes', filtro('proxima_em', 'LESS_THAN_OR_EQUAL', new Date().toISOString()), {
    limite: MAX_EXECUCOES,
  })
  for (const exec of vencidas) {
    if (Date.now() - inicio > 22000) break // a função agendada tem 30 s
    if (exec.status !== 'ativa') continue
    try {
      const auto = (await automacoes()).get(exec.automacao_id)
      if (!auto) {
        await atualizar('funil_execucoes', exec.id, { status: 'cancelada', proxima_em: null, motivo: 'A automação foi apagada' })
        continue
      }
      if (!auto.ativa) {
        // Desligada: fica guardada e volta de onde parou quando for ligada.
        await atualizar('funil_execucoes', exec.id, { status: 'pausada', proxima_em: null })
        continue
      }
      await atualizar('funil_execucoes', exec.id, await andar(exec, auto, ctx))
      resumo.execucoes++
    } catch (e) {
      resumo.erros++
      console.error('[motor] execução', exec.id, String(e))
    }
  }
  resumo.erros += ctx.erros

  // Sinal de vida (a tela mostra "o motor verificou há X minutos").
  try {
    const dados = { ultima_execucao: new Date().toISOString(), ultima_origem: origem, ultimo_resumo: resumo }
    await fs(
      `/funil_config/motor?${Object.keys(dados)
        .map((k) => 'updateMask.fieldPaths=' + k)
        .join('&')}`,
      { method: 'PATCH', body: JSON.stringify({ fields: campos(dados) }) },
    )
  } catch (e) {
    console.error('[motor] sinal', String(e))
  }
  return resumo
}

function agruparPessoas(leads) {
  const regs = leads.filter((l) => !l.excluido_em && !ehNewsletter(l))
  const pai = regs.map((_, i) => i)
  const raiz = (i) => (pai[i] === i ? i : (pai[i] = raiz(pai[i])))
  const porChave = new Map()
  regs.forEach((l, i) => {
    const chaves = []
    if (l.email) chaves.push('e:' + String(l.email).trim().toLowerCase())
    const w = digitos(l.whatsapp)
    if (w.length >= 10) chaves.push('w:' + w.slice(-11))
    for (const c of chaves) {
      const j = porChave.get(c)
      if (j === undefined) porChave.set(c, i)
      else pai[raiz(i)] = raiz(j)
    }
  })
  const grupos = new Map()
  regs.forEach((l, i) => grupos.set(raiz(i), [...(grupos.get(raiz(i)) || []), l]))
  return Array.from(grupos.values()).map(resumoPessoa).filter(Boolean)
}
