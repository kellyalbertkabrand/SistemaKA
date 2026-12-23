import { gravarPref, lerPref } from './ui'
import { clientesComTemplates } from '../templates/registry'
import { ICONES_MARCA } from './iconeMarca'

// O ESTÚDIO QUE ESTE APARELHO USA (dez/2026).
//
// `ka.ultimoEstudio` é gravado pelo DemoStudio com o slug da marca aberta
// naquele aparelho. Serve para devolver ao estúdio quem caiu na raiz ou na
// tela de login — um atalho salvo antes aponta para a raiz, e a raiz não é
// mais o estúdio de ninguém.
//
// ⚠️ Só a marca DESTE aparelho, nunca a lista: as outras marcas da KA não
// podem aparecer para o cliente de uma delas.
export function estudioDesteAparelho(): { slug: string; rotulo: string } | null {
  const slug = lerPref<string>('ka.ultimoEstudio', '')
  if (!slug) return null
  const marca = clientesComTemplates().find((c) => c.slug === slug)
  if (!marca) return null
  return { slug, rotulo: ICONES_MARCA[slug]?.nome ?? `estúdio da ${marca.nome}` }
}

// ESTE APARELHO É O DA KA? (dez/2026)
//
// A raiz virou página neutra, e no computador da KA ela oferecia "Abrir o
// Estúdio Shapes" — o último estúdio que ELA tinha aberto. Errado: na máquina
// dela, o endereço curto tem que ser o painel, como sempre foi.
//
// O sinal é simples e honesto: quem já ABRIU O PAINEL neste aparelho é a KA.
// O aparelho de um cliente nunca passa pelo painel, então nunca recebe a
// marca — e continua caindo na página neutra com o estúdio dele.
//
// ⚠️ Não é segurança, é conveniência: quem digitar /admin ganha a marca, mas
// essa pessoa JÁ achou o painel. Trancar de verdade é o modo seguro.
const CHAVE_PAINEL = 'ka.usaPainel'

export function marcarPainelUsado() {
  gravarPref(CHAVE_PAINEL, true)
}

export function painelDesteAparelho(): boolean {
  return lerPref<boolean>(CHAVE_PAINEL, false) === true
}
