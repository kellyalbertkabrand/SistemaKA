// ============================================================================
// FUNÇÃO AGENDADA (Netlify) — MOTOR DO FUNIL KA.
//
// O Netlify chama esta função sozinho a cada 5 minutos (só no site publicado).
// Ela roda uma "rodada" do motor de automações: lê os eventos novos, põe as
// pessoas nas automações e cumpre os passos que venceram. A lógica fica em
// ../lib/funil-motor.mjs (a mesma usada pelo botão "Rodar agora").
// ============================================================================

import { rodarMotor } from '../lib/funil-motor.mjs'

export default async () => {
  try {
    const resumo = await rodarMotor({ origem: 'agenda' })
    console.log('[funil-motor]', JSON.stringify(resumo))
  } catch (e) {
    console.error('[funil-motor] falhou', String(e))
  }
}

export const config = { schedule: '*/5 * * * *' }
