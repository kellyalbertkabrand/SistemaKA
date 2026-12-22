import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Loading } from './Loading'
import { ACESSO_ABERTO } from '../lib/config'

interface Props {
  children: ReactNode
  /** Quando definido, exige este papel; caso contrário, redireciona. */
  papel?: 'admin' | 'cliente'
}

export function ProtectedRoute({ children, papel }: Props) {
  const { session, perfil, loading, isAdmin } = useAuth()

  // MODO TESTE: acesso liberado, sem login (ver lib/config.ts).
  if (ACESSO_ABERTO) return <>{children}</>

  if (loading) return <Loading texto="Verificando acesso…" />
  if (!session) return <Navigate to="/login" replace />

  // Sem perfil em `usuarios` ainda (provisionamento) — tratar como cliente.
  // Logado mas não é a KA: vai para a área do cliente. (Era '/estudio', que
  // hoje é a ABA do painel — e, protegida, daria um laço de redirecionamento.)
  if (papel === 'admin' && !isAdmin) return <Navigate to="/area-cliente" replace />
  if (papel === 'cliente' && isAdmin) return <Navigate to="/admin" replace />

  // Evita warning de "perfil não usado" e documenta a dependência.
  void perfil

  return <>{children}</>
}
