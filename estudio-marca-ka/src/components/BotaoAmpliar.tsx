import { useEffect, useRef, useState } from 'react'

/**
 * Botão flutuante "Ampliar" — abre o card em tela cheia sem precisar subir a
 * página inteira.
 *
 * Por que existe: no celular o card fica grudado no topo, pequeno. Descendo
 * para mexer nos controles de baixo (véu, cores, assinatura), não dá para
 * conferir o resultado — o botão "⛶ Tela cheia" da barra já rolou para fora.
 *
 * Quando aparece: exatamente quando aquele botão da barra sai da tela, para
 * não haver dois botões iguais à vista ao mesmo tempo. No computador não
 * aparece (o CSS o esconde acima de 900px), porque lá o card já fica fixo em
 * tamanho cheio na coluna da direita.
 */
export function useAmpliarFlutuante() {
  const barraRef = useRef<HTMLDivElement | null>(null)
  const [mostrar, setMostrar] = useState(false)

  useEffect(() => {
    const alvo = barraRef.current
    if (!alvo || typeof IntersectionObserver === 'undefined') return

    // O cabeçalho é sticky e cobre o topo da tela: um botão por baixo dele
    // ainda conta como "visível" para o observador, mas o olho não vê. Daí a
    // margem negativa no topo, lida da MESMA variável que o CSS usa.
    const medida = getComputedStyle(document.documentElement)
      .getPropertyValue('--ka-top-h')
      .trim()
    const altura = parseInt(medida, 10)
    const margem = Number.isFinite(altura) ? altura : 0

    // Metade à vista, não "um fio à vista": no carrossel a barra ficava com
    // 12px espiando por baixo do cabeçalho — contava como visível, e o botão
    // flutuante não entrava justo quando era mais necessário.
    const obs = new IntersectionObserver(([e]) => setMostrar(e.intersectionRatio < 0.5), {
      rootMargin: `-${margem + 8}px 0px 0px 0px`,
      threshold: [0, 0.5, 1],
    })
    obs.observe(alvo)
    return () => obs.disconnect()
  }, [])

  return { barraRef, mostrar }
}

export function BotaoAmpliar({ mostrar, onAmpliar }: { mostrar: boolean; onAmpliar: () => void }) {
  if (!mostrar) return null
  return (
    <button
      type="button"
      className="ampliar-flutuante"
      onClick={onAmpliar}
      title="Ver o card grande"
      aria-label="Ampliar o card"
    >
      <span className="ampliar-flutuante__icone" aria-hidden="true">
        ⛶
      </span>
      Ampliar
    </button>
  )
}
