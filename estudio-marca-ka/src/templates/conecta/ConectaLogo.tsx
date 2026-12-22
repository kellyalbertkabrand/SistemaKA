// ============================================================================
// Logo do Conecta — arte OFICIAL, nas variantes do Design System:
//  • branco  → cards escuros/foto (com drop-shadow)
//  • full    → cards claros (turquesa + navy)
//  • ícone   → assinatura discreta no rodapé (só o símbolo)
// Assets em public/clientes/conecta/. Nunca SVG aproximado.
// ============================================================================

const SIMBOLO = {
  turquesa: '/clientes/conecta/conecta-simbolo.png',
  branco: '/clientes/conecta/conecta-simbolo-branco.png',
  navy: '/clientes/conecta/conecta-simbolo-marinho.png',
}
const WORDMARK = {
  turquesa: '/clientes/conecta/conecta-wordmark.png',
  branco: '/clientes/conecta/conecta-wordmark-branco.png',
  navy: '/clientes/conecta/conecta-wordmark-marinho.png',
}
// ⚠️ O PNG do wordmark passou de 400 para 420 px de altura (dez/2026): os
// fundos arredondados do C, do O e do C de ECTA vinham CORTADOS em linha reta
// no arquivo oficial e foram restaurados espelhando o topo intacto de cada
// letra (ver docs/conecta/03-simbolo-logo.md). Os fatores abaixo compensam a
// altura nova para a letra sair do MESMO tamanho e na MESMA linha de base.
const RATIO_WORDMARK = 2517 / 420 // largura/altura do PNG do wordmark
const FATOR_WORD = 0.462 // era 0.44 com o PNG de 400 px (0.44 × 420/400)
const FOLGA_TAG = 0.058 // era 0.08; a altura nova ja traz a sobra embaixo

/** Só o ícone (assinatura no rodapé dos slides internos). */
export function ConectaIconeAssinatura({
  escuro = true,
  tamanho = 20,
  opacidade = escuro ? 0.3 : 0.15,
}: {
  escuro?: boolean
  tamanho?: number
  opacidade?: number
}) {
  return (
    <img
      src={escuro ? SIMBOLO.branco : SIMBOLO.navy}
      alt="Conecta"
      crossOrigin="anonymous"
      style={{ height: tamanho, width: tamanho, objectFit: 'contain', opacity: opacidade, display: 'block' }}
    />
  )
}

/**
 * Lockup: símbolo + CONECTA + tagline. `cor` = 'auto' segue o fundo (branco no
 * escuro com drop-shadow; turquesa no claro); ou força 'branco'/'turquesa'/'navy'.
 */
export function ConectaLogo({
  escuro = true,
  altura = 64,
  cor = 'auto',
}: {
  escuro?: boolean
  altura?: number
  cor?: 'auto' | 'branco' | 'turquesa' | 'navy'
}) {
  const variante = cor === 'auto' ? (escuro ? 'branco' : 'turquesa') : cor
  const corSimbolo = variante
  const corWord = variante
  const corTag = variante === 'branco' ? '#FFFFFF' : variante === 'turquesa' ? '#00CEC9' : '#1B2A4A'
  const hWord = altura * FATOR_WORD
  const sombra = variante === 'branco' && escuro ? 'drop-shadow(0 2px 10px rgba(0,0,0,0.5))' : 'none'
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: altura * 0.16, filter: sombra }}>
      <img
        src={SIMBOLO[corSimbolo]}
        alt="Conecta"
        crossOrigin="anonymous"
        style={{ height: altura, width: altura, objectFit: 'contain', display: 'block', flex: 'none' }}
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: altura * FOLGA_TAG }}>
        <img
          src={WORDMARK[corWord]}
          alt="CONECTA"
          crossOrigin="anonymous"
          style={{ height: hWord, width: hWord * RATIO_WORDMARK, objectFit: 'contain', display: 'block' }}
        />
        <span
          style={{
            color: corTag,
            opacity: escuro ? 0.92 : 0.7,
            fontWeight: 500,
            fontSize: altura * 0.135,
            letterSpacing: '0.14em',
            whiteSpace: 'nowrap',
          }}
        >
          NÚCLEO DE NEGÓCIOS ACIGRA
        </span>
      </div>
    </div>
  )
}
