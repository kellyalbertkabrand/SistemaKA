// ============================================================================
// FUNÇÃO DE SERVIDOR (Netlify) — "RODAR AGORA" DO MOTOR DO FUNIL KA.
//
// O motor roda sozinho a cada 5 minutos (funil-motor.mjs). Este endereço deixa
// a KA rodar uma rodada na hora, pelo botão da tela Automações — útil para ver
// uma automação nova funcionando sem esperar. Inclui a busca diária de quem
// está parado numa etapa.
//
// Segurança: só atende a KA logada (token do Firebase conferido no Google),
// como a funil-mailerlite.
// ============================================================================

import { rodarMotor } from '../lib/funil-motor.mjs'

const FIREBASE_WEB_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyB0wvONtPSbE8dleIYlzmWxeylVxfkZGm0'
const ADMINS = (process.env.FUNIL_ADMIN_EMAILS || 'kellyalbertka@gmail.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean)

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') return resposta(405, { erro: 'Método não permitido.' })
  const token = (event.headers.authorization || event.headers.Authorization || '').replace(/^Bearer\s+/i, '')
  if (!(await conferirLogin(token))) {
    return resposta(401, { erro: 'Entre com o seu login de administradora para rodar o motor.', codigo: 'login' })
  }
  try {
    const resumo = await rodarMotor({ forcarDiario: true, origem: 'manual' })
    return resposta(200, { ok: true, resumo })
  } catch (e) {
    return resposta(200, { erro: e instanceof Error ? e.message : String(e) })
  }
}

async function conferirLogin(token) {
  if (!token || token.length < 100) return null
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
    })
    if (!r.ok) return null
    const u = ((await r.json()).users || [])[0]
    const email = String((u && u.email) || '').toLowerCase()
    return email && u.emailVerified && ADMINS.includes(email) ? email : null
  } catch {
    return null
  }
}

function resposta(status, corpo) {
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    body: JSON.stringify(corpo),
  }
}
