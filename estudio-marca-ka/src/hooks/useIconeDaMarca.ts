import { useEffect } from 'react'
import { aplicarIconeDaMarca } from '../lib/iconeMarca'

/**
 * Enquanto o estúdio de uma marca está aberto, o atalho que a pessoa salvar na
 * tela do celular leva o monograma e o nome DAQUELA marca. Ao sair, volta ao
 * ícone da KA.
 */
export function useIconeDaMarca(slug: string | null | undefined) {
  useEffect(() => {
    aplicarIconeDaMarca(slug ?? null)
    return () => aplicarIconeDaMarca(null)
  }, [slug])
}
