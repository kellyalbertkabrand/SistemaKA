import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Loading } from '../components/Loading'
import { lerPref } from '../lib/ui'
import { clientesComTemplates } from '../templates/registry'
import { ICONES_MARCA } from '../lib/iconeMarca'

// A VOLTA PARA O ESTÚDIO (dez/2026).
//
// Um atalho que o cliente salvou ANTES aponta para a raiz do site, e a raiz
// agora pede login — para ele, um beco sem saída ("fui entrar e apareceu esta
// tela"). Se ESTE aparelho já abriu um estúdio, o login oferece a volta.
//
// Só a marca que este aparelho usou: a lista de clientes da KA não aparece.
function estudioDesteAparelho(): { slug: string; rotulo: string } | null {
  const slug = lerPref<string>('ka.ultimoEstudio', '')
  if (!slug) return null
  const marca = clientesComTemplates().find((c) => c.slug === slug)
  if (!marca) return null
  return { slug, rotulo: ICONES_MARCA[slug]?.nome ?? `estúdio da ${marca.nome}` }
}

export function Login() {
  const { session, loading, isAdmin, erroLogin, signIn, signInGoogle } = useAuth()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [estudio] = useState(estudioDesteAparelho)

  if (loading) return <Loading texto="Carregando…" />

  // Já logado → manda para a área certa conforme o papel.
  if (session) return <Navigate to={isAdmin ? '/admin' : '/area-cliente'} replace />

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    setEnviando(true)
    const { error } = await signIn(email.trim(), senha)
    setEnviando(false)
    if (error) setErro(error)
    // Em caso de sucesso, o onAuthStateChange redireciona via <Navigate> acima.
  }

  async function entrarGoogle() {
    setErro(null)
    setEnviando(true)
    const { error } = await signInGoogle()
    setEnviando(false)
    if (error) setErro(error)
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-card__brand">
          Publicações da <span>Marca</span>
        </div>
        <div className="auth-card__sub">Sistema Visual · KA</div>

        {(erro || erroLogin) && <div className="auth-error">{traduzErro(erro || erroLogin || '')}</div>}

        <button
          type="button"
          className="btn btn--google"
          onClick={() => void entrarGoogle()}
          disabled={enviando}
          style={{ width: '100%', marginBottom: '1rem' }}
        >
          Entrar com o Google
        </button>

        <div className="auth-ou">ou com e-mail e senha</div>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="senha">Senha</label>
            <input
              id="senha"
              type="password"
              autoComplete="current-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </div>
          <button className="btn" type="submit" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>

        {estudio && (
          <div className="auth-cliente">
            <p>É cliente e caiu aqui? Esta tela é só da Kelly.</p>
            <Link className="btn btn--voltar" to={`/${estudio.slug}`}>
              ← Abrir o {estudio.rotulo}
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

function traduzErro(msg: string): string {
  if (/invalid login credentials|invalid-credential|wrong-password|user-not-found/i.test(msg))
    return 'E-mail ou senha incorretos.'
  if (/email not confirmed/i.test(msg)) return 'Confirme seu e-mail antes de entrar.'
  // O caso que trancaria a KA para fora do próprio painel: o endereço do site
  // não está na lista de domínios autorizados do Firebase. A correção é no
  // Console do Firebase e só a dona da conta pode fazer — então a tela diz
  // onde, em vez de mostrar o erro cru em inglês.
  if (/unauthorized-domain/i.test(msg))
    return (
      'O Google não aceitou o login neste endereço. No Console do Firebase: ' +
      'Authentication → Settings → Authorized domains → Add domain, e adicione ' +
      `"${typeof window === 'undefined' ? '' : window.location.hostname}". ` +
      'Depois volte e entre de novo.'
    )
  if (/popup-blocked|popup-closed-by-user/i.test(msg))
    return 'O navegador bloqueou a janela do Google. Libere a janela para este site e tente de novo.'
  if (/network-request-failed/i.test(msg))
    return 'Sem conexão com o Google agora. Confira a internet e tente de novo.'
  if (/too-many-requests/i.test(msg))
    return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.'
  return msg
}
