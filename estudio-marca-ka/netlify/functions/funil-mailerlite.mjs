// ============================================================================
// FUNÇÃO DE SERVIDOR (Netlify) — FUNIL KA ↔ MAILERLITE.
//
// A aba Funil KA chama esta função para falar com o MailerLite. A chave do
// MailerLite fica SÓ aqui, na variável de ambiente MAILERLITE_API_KEY do
// projeto "estudio-marca-ka" no Netlify — nunca vai para o navegador.
//
// Segurança: o painel está em acesso aberto (lib/config.ts), então esta função
// NÃO confia em quem chama. Ela exige o token de login do Firebase (o mesmo do
// "Entrar com Google" do app), confere esse token no próprio Google e só
// atende o(s) e-mail(s) de admin. Sem login, não lê nem grava nada.
//
// Ações (POST { acao, ... }):
//   status     → { configurado }
//   grupos     → { grupos: [{ id, nome, ativos, abertura, cliques }] }
//   campanhas  → { campanhas: [{ id, nome, assunto, enviada_em, enviados, abertura, cliques }] }
//   mover      { email, nome, para, de } → põe no grupo `para`, tira do `de`
// ============================================================================

const ML = 'https://connect.mailerlite.com/api'
// Config web do Firebase: é pública por design (a mesma do front). Serve só
// para pedir ao Google que confira o token de login.
const FIREBASE_WEB_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyB0wvONtPSbE8dleIYlzmWxeylVxfkZGm0'
const ADMINS = (process.env.FUNIL_ADMIN_EMAILS || 'kellyalbertka@gmail.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean)

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return resposta(405, { erro: 'Método não permitido.' })

  const token = (event.headers.authorization || event.headers.Authorization || '').replace(/^Bearer\s+/i, '')
  const quem = await conferirLogin(token)
  if (!quem) return resposta(401, { erro: 'Entre com o seu login de administradora para usar o MailerLite.', codigo: 'login' })

  let dados = {}
  try {
    dados = JSON.parse(event.body || '{}')
  } catch {
    return resposta(400, { erro: 'Pedido inválido.' })
  }

  const chave = process.env.MAILERLITE_API_KEY
  if (!chave) {
    return resposta(200, {
      configurado: false,
      codigo: 'sem_chave',
      erro: 'A chave do MailerLite ainda não está no Netlify deste app (variável MAILERLITE_API_KEY).',
    })
  }

  try {
    switch (dados.acao) {
      case 'status':
        await ml(chave, '/groups?limit=1')
        return resposta(200, { configurado: true })
      case 'grupos':
        return resposta(200, { grupos: await listarGrupos(chave) })
      case 'campanhas':
        return resposta(200, { campanhas: await listarCampanhas(chave) })
      case 'mover':
        return resposta(200, await mover(chave, dados))
      default:
        return resposta(400, { erro: 'Ação desconhecida.' })
    }
  } catch (e) {
    return resposta(200, { erro: e instanceof Error ? e.message : String(e) })
  }
}

// ---- Login ------------------------------------------------------------------

/** Confere o token no Google (Identity Toolkit). Devolve o e-mail se for admin. */
async function conferirLogin(token) {
  if (!token || token.length < 100) return null
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
    })
    if (!r.ok) return null
    const j = await r.json()
    const u = j.users && j.users[0]
    const email = String((u && u.email) || '').toLowerCase()
    if (!email || !u.emailVerified || !ADMINS.includes(email)) return null
    return email
  } catch {
    return null
  }
}

// ---- MailerLite -------------------------------------------------------------

async function ml(chave, caminho, opcoes = {}) {
  const r = await fetch(ML + caminho, {
    ...opcoes,
    headers: {
      Authorization: `Bearer ${chave}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  })
  if (r.status === 401) throw new Error('O MailerLite recusou a chave. Gere uma nova e troque no Netlify.')
  if (r.status === 429) throw new Error('O MailerLite pediu uma pausa (muitos pedidos). Tente de novo em 1 minuto.')
  if (r.status === 204) return {}
  const j = await r.json().catch(() => ({}))
  if (!r.ok) {
    const msg = (j && (j.message || (j.errors && Object.values(j.errors).flat()[0]))) || `MailerLite respondeu ${r.status}.`
    const err = new Error(String(msg))
    err.status = r.status
    throw err
  }
  return j
}

/** Taxa do MailerLite: vem como { float, string } ou número. Devolve "25%". */
function taxa(v) {
  if (v == null) return ''
  if (typeof v === 'object') {
    if (v.string) return String(v.string)
    if (typeof v.float === 'number') return `${Math.round(v.float * 1000) / 10}%`
    return ''
  }
  if (typeof v === 'number') return `${Math.round((v <= 1 ? v * 100 : v) * 10) / 10}%`
  return String(v)
}

async function listarGrupos(chave) {
  const j = await ml(chave, '/groups?limit=100&sort=name')
  return (j.data || []).map((g) => ({
    id: String(g.id),
    nome: g.name || '',
    ativos: Number(g.active_count || 0),
    abertura: taxa(g.open_rate),
    cliques: taxa(g.click_rate),
  }))
}

async function listarCampanhas(chave) {
  const j = await ml(chave, '/campaigns?filter[status]=sent&limit=10')
  return (j.data || []).map((c) => {
    const s = c.stats || {}
    return {
      id: String(c.id),
      nome: c.name || '',
      assunto: (c.emails && c.emails[0] && c.emails[0].subject) || '',
      enviada_em: c.finished_at || c.scheduled_for || c.created_at || '',
      enviados: Number(s.sent || 0),
      abertura: taxa(s.open_rate),
      cliques: taxa(s.click_rate),
    }
  })
}

const idValido = (v) => typeof v === 'string' && /^\d{1,30}$/.test(v)

async function mover(chave, { email, nome, para, de }) {
  const mail = String(email || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) throw new Error('E-mail inválido.')
  const grupoPara = idValido(para) ? para : null
  const grupoDe = idValido(de) && de !== para ? de : null

  // Cria ou atualiza o assinante; `groups` ACRESCENTA o grupo (não tira dos
  // outros). Quem tinha cancelado a inscrição continua cancelado.
  const corpo = { email: mail, fields: { name: String(nome || '').slice(0, 120) } }
  if (grupoPara) corpo.groups = [grupoPara]
  const j = await ml(chave, '/subscribers', { method: 'POST', body: JSON.stringify(corpo) })
  const id = j && j.data && j.data.id

  if (grupoDe && id) {
    try {
      await ml(chave, `/subscribers/${id}/groups/${grupoDe}`, { method: 'DELETE' })
    } catch (e) {
      if (e.status !== 404) throw e // não estava no grupo: tudo certo
    }
  }
  return { ok: true }
}

function resposta(status, corpo) {
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    body: JSON.stringify(corpo),
  }
}
