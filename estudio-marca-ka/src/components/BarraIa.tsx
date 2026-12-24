import { useRef, useState } from 'react'
import type { Template } from '../templates/types'
import { campoVisivel } from '../templates/types'
import { pedirCardsIa, type CardIa } from '../lib/iaEstudio'
import { autoAltura } from '../lib/ui'

// ============================================================================
// BARRA DE IA DO ESTÚDIO (dez/2026)
//
// A KA escreve o que quer em português e a IA devolve os cards preenchidos.
// Usada em DOIS lugares, com o mesmo componente:
//   • EditorPeca  → `fixo` = o modelo aberto; preenche ESTE card.
//   • Carrossel   → sem `fixo`; a IA escolhe os modelos e monta os slides.
//
// ⚠️ Só aparece quando o estúdio é aberto PELO PAINEL da KA (prop `admin` do
// BrandStudio). Os estúdios dos clientes são públicos e sem login: uma barra
// de IA ali seria um botão que qualquer pessoa com o link aperta, na conta da
// Anthropic da KA. Decisão dela, dez/2026 — liberar para cliente depende de
// pôr um teto por aparelho antes.
// ============================================================================

/** Os modelos que a IA escolheu precisam de foto que a pessoa ainda não subiu? */
function pedemFoto(cards: CardIa[], templates: Template[]): number {
  let n = 0
  for (const c of cards) {
    const t = templates.find((x) => x.id === c.templateId)
    if (!t) continue
    const precisa = t.campos.some(
      (campo) =>
        campo.tipo === 'imagem' &&
        campoVisivel(campo, c.valores) &&
        !String(c.valores[campo.id] ?? ''),
    )
    if (precisa) n += 1
  }
  return n
}

export function BarraIa({
  marca,
  marcaNome,
  templates,
  fixo,
  ocupado,
  aoReceber,
}: {
  marca: string
  marcaNome: string
  templates: Template[]
  /** Modelo já escolhido (editor de peça única). Sem ele, a IA escolhe. */
  fixo?: Template
  ocupado?: boolean
  aoReceber: (cards: CardIa[]) => void
}) {
  const [pedido, setPedido] = useState('')
  const [quantos, setQuantos] = useState(0) // 0 = a IA decide
  const [rodando, setRodando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [feito, setFeito] = useState<string | null>(null)
  const caixa = useRef<HTMLTextAreaElement>(null)

  const travado = rodando || Boolean(ocupado)

  async function gerar() {
    const texto = pedido.trim()
    if (!texto) {
      setErro('Escreva o que você quer criar.')
      return
    }
    setErro(null)
    setFeito(null)
    setRodando(true)
    try {
      const { cards, resumo } = await pedirCardsIa({
        marca,
        marcaNome,
        pedido: texto,
        templates,
        fixo,
        quantos: fixo ? 1 : quantos,
      })
      aoReceber(cards)
      const semFoto = pedemFoto(cards, templates)
      const quantosFeitos = cards.length === 1 ? '1 card' : `${cards.length} cards`
      setFeito(
        [
          resumo || `${quantosFeitos} pronto${cards.length === 1 ? '' : 's'}.`,
          semFoto
            ? `${semFoto === 1 ? '1 card espera' : `${semFoto} cards esperam`} a foto: é só subir.`
            : '',
          'Confira e ajuste o que quiser: é tudo campo normal do editor.',
        ]
          .filter(Boolean)
          .join(' '),
      )
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não deu para falar com a IA agora.')
    } finally {
      setRodando(false)
    }
  }

  return (
    <div className="ia-estudio">
      <div className="ia-estudio__head">
        <h3>🤖 Pedir à IA</h3>
        <p>
          Escreva o que você quer e a IA preenche {fixo ? 'este card' : 'os cards'} na identidade
          da {marcaNome.split('|')[0].trim()}. Ela não desenha: escolhe{' '}
          {fixo ? 'o conteúdo' : 'o modelo e o conteúdo'} e preenche os campos. Fonte, paleta e
          layout continuam travados.
        </p>
      </div>

      <textarea
        ref={caixa}
        className="ia-estudio__pedido"
        rows={3}
        value={pedido}
        disabled={travado}
        placeholder={
          fixo
            ? 'Ex.: uma afirmação sobre por que posicionamento não é slogan'
            : 'Ex.: um carrossel explicando por que marca forte atravessa crise, para dono de negócio médio'
        }
        onChange={(e) => {
          setPedido(e.target.value)
          autoAltura(e.target)
        }}
        onKeyDown={(e) => {
          // Ctrl/Cmd + Enter gera, como em todo editor.
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') gerar()
        }}
      />

      <div className="ia-estudio__acoes">
        {!fixo && (
          <label className="ia-estudio__quantos">
            Quantos cards
            <select
              value={quantos}
              disabled={travado}
              onChange={(e) => setQuantos(Number(e.target.value))}
            >
              <option value={0}>A IA decide</option>
              {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="button" className="btn" onClick={gerar} disabled={travado}>
          {rodando ? 'Montando…' : fixo ? 'Preencher este card' : 'Montar os cards'}
        </button>
      </div>

      {rodando && (
        <p className="ia-estudio__nota">
          Escrevendo… costuma levar de 10 a 30 segundos. Não feche esta tela.
        </p>
      )}
      {erro && <p className="ia-estudio__erro">{erro}</p>}
      {feito && !rodando && <p className="ia-estudio__ok">✓ {feito}</p>}
    </div>
  )
}
