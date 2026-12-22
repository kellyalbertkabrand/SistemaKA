// ENDEREÇO PRÓPRIO DE CADA MARCA (dez/2026)
//
// O cliente não deve receber o endereço do sistema da KA. Em
// `conecta.kellyalbert.com.br`, por exemplo, o painel de gestão simplesmente
// NÃO EXISTE: a raiz é o estúdio do Conecta e qualquer outro caminho cai nele.
// Assim, apagar o que vem depois da barra não leva a lugar nenhum da KA.
//
// A marca sai do PRIMEIRO rótulo do endereço (o pedaço antes do primeiro
// ponto), desde que ele seja o slug de uma marca que tem layouts.
import { clientesComTemplates } from '../templates/registry'

// Rótulos que NUNCA são marca, mesmo que um dia alguém crie um slug igual.
const RESERVADOS = new Set(['www', 'estudiodemarca', 'app', 'admin', 'localhost', 'mail', 'webmail'])

/**
 * A marca dona deste endereço, ou `null` quando é o endereço do sistema da KA.
 *
 * Recebe o hostname para poder ser testada fora do navegador.
 */
export function marcaDoHost(hostname?: string): string | null {
  const host = (hostname ?? (typeof window === 'undefined' ? '' : window.location.hostname))
    .toLowerCase()
    .trim()
  if (!host) return null

  const partes = host.split('.')
  // Só um rótulo ("localhost") ou um endereço de IP: é desenvolvimento.
  if (partes.length < 2) return null
  if (/^\d+$/.test(partes[partes.length - 1])) return null

  // "www.conecta.kellyalbert.com.br" conta como o Conecta.
  const primeiro = partes[0] === 'www' && partes.length > 2 ? partes[1] : partes[0]
  if (!primeiro || RESERVADOS.has(primeiro)) return null
  // Prévias do Netlify: "estudiodemarca--estudio-marca-ka.netlify.app".
  if (primeiro.includes('--')) return null

  const marcas = clientesComTemplates().map((c) => c.slug)
  return marcas.includes(primeiro) ? primeiro : null
}
