import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { estudioDesteAparelho, painelDesteAparelho } from '../lib/ultimoEstudio'

// A RAIZ NÃO É MAIS O PAINEL (dez/2026).
//
// Motivo, nas palavras da KA: "Eu simplesmente mandei o meu sistema para um
// monte de pessoas." Os links enviados aos clientes são
// `estudiodemarca.kellyalbert.com.br/<marca>`; apagar o trecho depois da barra
// caía na gestão (clientes, cobranças, financeiro), porque a raiz ERA o
// AdminPanel. Agora a raiz é esta página, que não tem nada do negócio da KA,
// e o painel mora em `/admin`.
//
// É o remédio que não depende de DNS: vale para TODAS as marcas de uma vez e
// para os links que já estão na mão das pessoas. O endereço próprio de cada
// marca (conecta.kellyalbert.com.br, ver lib/host.ts) continua sendo o
// acabamento — lá o painel nem existe.
//
// ⚠️ NÃO colocar aqui um link para o painel. Enquanto ACESSO_ABERTO for
// `true`, qualquer link daqui é uma porta aberta — é exatamente o buraco que
// esta página fecha. A KA entra digitando /admin (é o que o atalho dela usa,
// ver public/site.webmanifest).
export function Raiz() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [estudio] = useState(estudioDesteAparelho)
  // O APARELHO DA KA VOLTA A ENTRAR PELO ENDEREÇO CURTO (dez/2026).
  // No computador dela a página oferecia "Abrir o Estúdio Shapes" (o último
  // estúdio que ela tinha aberto) — na máquina dela, a raiz tem que ser o
  // painel, como sempre foi. Quem já abriu o painel neste aparelho é ela.
  const [ehDaKA] = useState(painelDesteAparelho)

  // Link ANTIGO do painel (/?aba=clientes&id=…) ainda funciona: manda para a
  // URL limpa. Sem isso, um favorito antigo da KA morreria nesta página.
  const aba = params.get('aba')
  useEffect(() => {
    if (!aba) return
    const q = new URLSearchParams()
    const marca = params.get('marca')
    const id = params.get('id')
    if (marca) q.set('marca', marca)
    if (id) q.set('id', id)
    const qs = q.toString()
    navigate(`/${aba}${qs ? `?${qs}` : ''}`, { replace: true })
  }, [aba, params, navigate])

  if (aba) return null
  if (ehDaKA) return <Navigate to="/admin" replace />

  return (
    <div className="auth-wrap">
      <div className="auth-card raiz-card">
        <div className="auth-card__brand">
          Estúdio <span>de Marca</span>
        </div>
        <div className="auth-card__sub">KA · Inteligência para Marcas</div>

        {estudio ? (
          <>
            <p className="raiz-texto">Neste aparelho você usa o {estudio.rotulo}.</p>
            <Link className="btn" to={`/${estudio.slug}`}>
              Abrir o {estudio.rotulo}
            </Link>
          </>
        ) : (
          <p className="raiz-texto">
            O endereço do seu estúdio termina com o nome da sua marca. Use o link que você recebeu.
          </p>
        )}
      </div>
    </div>
  )
}
