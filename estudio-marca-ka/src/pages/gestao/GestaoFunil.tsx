import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Busca, normalizar } from '../../components/Busca'
import { useToast } from '../../components/Toast'
import { useAuth } from '../../context/AuthContext'
import { useArrastarCartoes } from '../../hooks/useArrastarCartoes'
import { confirmar } from '../../lib/confirmar'
import { formatarData } from '../../lib/gestao'
import { lerPref, gravarPref } from '../../lib/ui'
import { abrirWhatsApp } from '../../lib/whatsapp'
import {
  CAMINHO,
  CONFIG_PADRAO,
  ETAPAS,
  MENSAGENS_PADRAO,
  diasDesde,
  lerConfig,
  listarPessoas,
  mailerlite,
  mensagemDaEtapa,
  moverPessoa,
  podeReceberEmail,
  rotuloEtapa,
  salvarConfig,
  ErroML,
  type CampanhaML,
  type ConfigFunil,
  type EtapaFunil,
  type GrupoML,
  type Pessoa,
} from '../../lib/funil'
import { Automacoes, Hoje, PainelPessoa } from './FunilAutomacoes'
import '../../styles/funil.css'

// ============================================================================
// Aba FUNIL KA — o caminho de quem chega pelo site até virar cliente.
//
// Quatro visões:
//  • Quadro    — um cartão por pessoa, arrastável entre as etapas;
//  • Números   — quanto o funil converte de etapa em etapa e de onde vem gente;
//  • E-mails   — ligação com o MailerLite (cada etapa → um grupo; o grupo
//                dispara a automação lá), grupos e campanhas com abertura;
//  • WhatsApp  — a mensagem pronta de cada etapa e a conexão oficial (próximo
//                passo).
// ============================================================================

type Visao = 'hoje' | 'quadro' | 'automacoes' | 'numeros' | 'emails' | 'whatsapp'

const VISOES: { valor: Visao; rotulo: string }[] = [
  { valor: 'hoje', rotulo: 'Hoje' },
  { valor: 'quadro', rotulo: 'Quadro' },
  { valor: 'automacoes', rotulo: 'Automações' },
  { valor: 'numeros', rotulo: 'Números' },
  { valor: 'emails', rotulo: 'E-mails' },
  { valor: 'whatsapp', rotulo: 'WhatsApp' },
]

const PREF_VISAO = 'ka.funil.visao'

function primeiro(nome: string): string {
  return (nome || '').trim().split(/\s+/)[0] || ''
}

function rotuloFerramentas(p: Pessoa): string {
  const tem = (f: string) => p.ferramentas.includes(f as never)
  if (tem('teste') && tem('formulario')) return 'Teste + Formulário'
  if (tem('formulario')) return 'Formulário'
  return 'Teste'
}

export function GestaoFunil() {
  const { mostrar } = useToast()
  const { session } = useAuth()
  const [visao, setVisao] = useState<Visao>(() => lerPref<Visao>(PREF_VISAO, 'quadro'))
  const [pessoas, setPessoas] = useState<Pessoa[]>([])
  const [cfg, setCfg] = useState<ConfigFunil>(CONFIG_PADRAO)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [aberta, setAberta] = useState<Pessoa | null>(null)
  const [totalHoje, setTotalHoje] = useState<number | null>(null)

  const recarregar = useCallback(async () => {
    setCarregando(true)
    setErro(null)
    try {
      const [ps, c] = await Promise.all([listarPessoas(), lerConfig()])
      setPessoas(ps)
      setCfg(c)
    } catch (e) {
      setErro(`Não consegui carregar o funil: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    void recarregar()
  }, [recarregar])

  function trocarVisao(v: Visao) {
    setVisao(v)
    gravarPref(PREF_VISAO, v)
  }

  async function guardarConfig(nova: ConfigFunil, aviso = 'Configuração salva.') {
    const antes = cfg
    setCfg(nova)
    try {
      await salvarConfig(nova)
      mostrar(aviso, 'ok')
    } catch {
      setCfg(antes)
      mostrar('Não consegui salvar. Tente de novo.', 'erro')
    }
  }

  /** Muda a etapa e, se a etapa tiver grupo no MailerLite, leva a pessoa para lá. */
  async function mudarEtapa(p: Pessoa, para: EtapaFunil) {
    if (p.etapa === para) return
    const anterior = p.etapa
    const agora = new Date().toISOString()
    setPessoas((ps) =>
      ps.map((x) =>
        x.chave === p.chave
          ? { ...x, etapa: para, desde: agora, alcance: Math.max(x.alcance, CAMINHO.indexOf(para)) }
          : x,
      ),
    )
    try {
      await moverPessoa(p, para)
    } catch {
      mostrar('Não consegui salvar a etapa. Tente de novo.', 'erro')
      void recarregar()
      return
    }
    const gPara = cfg.grupos[para] || null
    const gDe = cfg.tirarDoAnterior ? cfg.grupos[anterior] || null : null
    if ((gPara || gDe) && session && podeReceberEmail(p)) {
      try {
        await mailerlite.mover(p.email, p.nome, gPara, gDe)
        mostrar(`${primeiro(p.nome)} foi para "${rotuloEtapa(para)}" e o MailerLite já foi atualizado.`, 'ok')
      } catch (e) {
        mostrar(`Etapa salva, mas o MailerLite falhou: ${e instanceof Error ? e.message : ''}`, 'erro')
      }
      return
    }
    mostrar(`${primeiro(p.nome)} foi para "${rotuloEtapa(para)}".`, 'ok')
  }

  return (
    <>
      <div className="gestao-acoes">
        <button className="btn--ghost" onClick={() => void recarregar()}>
          ↻ Atualizar
        </button>
        <span className="espaco" />
      </div>

      <div className="ferr-abas funil-abas" role="tablist" aria-label="Visão do funil">
        {VISOES.map((v) => (
          <button
            key={v.valor}
            role="tab"
            aria-selected={visao === v.valor}
            className={`ferr-aba ${visao === v.valor ? 'ferr-aba--on' : ''}`}
            onClick={() => trocarVisao(v.valor)}
          >
            {v.rotulo}
            {v.valor === 'hoje' && !!totalHoje && <span className="funil-abas__n">{totalHoje}</span>}
          </button>
        ))}
      </div>

      {erro && <div className="erro-msg">{erro}</div>}
      {carregando && <p className="funil-nota">Carregando…</p>}

      {!carregando && visao === 'hoje' && (
        <Hoje pessoas={pessoas} aoAbrirPessoa={setAberta} aoMudarTotal={setTotalHoje} />
      )}
      {!carregando && visao === 'quadro' && (
        <Quadro pessoas={pessoas} cfg={cfg} aoMudarEtapa={(p, e) => void mudarEtapa(p, e)} aoAbrirPessoa={setAberta} />
      )}
      {!carregando && visao === 'automacoes' && <Automacoes pessoas={pessoas} aoAbrirPessoa={setAberta} />}
      {!carregando && visao === 'numeros' && <Numeros pessoas={pessoas} />}
      {!carregando && visao === 'emails' && (
        <Emails pessoas={pessoas} cfg={cfg} aoSalvar={(c, aviso) => void guardarConfig(c, aviso)} />
      )}
      {!carregando && visao === 'whatsapp' && (
        <WhatsApp cfg={cfg} aoSalvar={(c) => void guardarConfig(c, 'Mensagens salvas.')} />
      )}
      {aberta && <PainelPessoa p={aberta} aoFechar={() => setAberta(null)} />}
    </>
  )
}

// ============================================================================
// QUADRO
// ============================================================================

function Quadro({
  pessoas,
  cfg,
  aoMudarEtapa,
  aoAbrirPessoa,
}: {
  pessoas: Pessoa[]
  cfg: ConfigFunil
  aoMudarEtapa: (p: Pessoa, e: EtapaFunil) => void
  aoAbrirPessoa: (p: Pessoa) => void
}) {
  const navigate = useNavigate()
  const [busca, setBusca] = useState('')
  const [verAgoraNao, setVerAgoraNao] = useState(() => lerPref('ka.funil.agoranao', false))

  const filtradas = useMemo(() => {
    const t = normalizar(busca)
    if (!t) return pessoas
    return pessoas.filter((p) =>
      normalizar(`${p.nome} ${p.email} ${p.negocio} ${p.fonte} ${p.origemPrimeira} ${p.tags.join(' ')}`).includes(t),
    )
  }, [pessoas, busca])

  const colunas = ETAPAS.map((e) => e.valor).filter((e) => e !== 'agora_nao' || verAgoraNao)
  const daColuna = (e: EtapaFunil) => filtradas.filter((p) => p.etapa === e)

  const arrastar = useArrastarCartoes<EtapaFunil>({
    colunas,
    itensDaColuna: (col) => daColuna(col).map((p) => p.chave),
    aoSoltar: (de, origem, para) => {
      if (origem === para) return
      const p = pessoas.find((x) => x.chave === de)
      if (p) aoMudarEtapa(p, para)
    },
  })

  if (pessoas.length === 0) {
    return (
      <div className="card">
        <h3>O funil ainda está vazio.</h3>
        <p>
          Cada pessoa que fizer o teste em kellyalbert.com.br/valorpercebido ou preencher o formulário em
          /projetodeposicionamento entra aqui, na etapa "Entrou".
        </p>
      </div>
    )
  }

  return (
    <>
      <div className="funil-barra-topo">
        <Busca valor={busca} aoMudar={setBusca} placeholder="Buscar nome, negócio ou origem" />
        <label className="funil-check">
          <input
            type="checkbox"
            checked={verAgoraNao}
            onChange={(e) => {
              setVerAgoraNao(e.target.checked)
              gravarPref('ka.funil.agoranao', e.target.checked)
            }}
          />
          <span>mostrar "Agora não"</span>
        </label>
      </div>
      <p className="funil-nota">
        Segure o cartão e arraste para outra etapa. Se a etapa tiver um grupo do MailerLite, a pessoa entra
        nele na hora.
      </p>

      <div className="ativ-quadro funil-quadro">
        {colunas.map((col) => {
          const lista = daColuna(col)
          const recebendo = arrastar.colunaAlvo === col && arrastar.arrastando !== null
          const temGrupo = !!cfg.grupos[col]
          return (
            <section
              key={col}
              className={`ativ-col etapa--${col} ${recebendo ? 'ativ-col--recebendo' : ''}`}
              ref={(el) => arrastar.registrarColuna(col, el)}
            >
              <header className="ativ-col__cab">
                <h3 className="ativ-col__tit">
                  {rotuloEtapa(col)}
                  {temGrupo && (
                    <span className="funil-ml" title="Esta etapa tem grupo no MailerLite">
                      ✉
                    </span>
                  )}
                </h3>
                <span className="ativ-col__n">{lista.length}</span>
              </header>
              <div className="ativ-col__corpo">
                {lista.length === 0 && <p className="ativ-vazio">—</p>}
                {lista.map((p) => {
                  const arrastando = arrastar.arrastando === p.chave
                  const alvo = arrastar.alvo === p.chave && arrastar.arrastando && arrastar.arrastando !== p.chave
                  const dias = diasDesde(p.desde)
                  return (
                    <article
                      key={p.chave}
                      ref={(el) => arrastar.registrarCartao(p.chave, el)}
                      className={`quadro-card funil-card ${arrastando ? 'quadro-card--arrastando' : ''} ${
                        alvo ? 'quadro-card--alvo' : ''
                      }`}
                      onPointerDown={(e) => arrastar.aoPressionar(e, col, p.chave)}
                      style={
                        arrastando
                          ? {
                              transform: `translate(${arrastar.desloc.x}px, ${arrastar.desloc.y}px) scale(1.03)`,
                              zIndex: 30,
                            }
                          : undefined
                      }
                    >
                      <div className="quadro-card__cliente">{rotuloFerramentas(p)}</div>
                      <div className="quadro-card__nome">{p.nome}</div>
                      {p.negocio && <div className="funil-card__negocio">{p.negocio}</div>}
                      {p.valorReal != null && p.valorPercebido != null && (
                        <div className="funil-card__resultado">
                          entrega {p.valorReal}% · cliente enxerga {p.valorPercebido}%
                        </div>
                      )}
                      <div className="funil-card__selos">
                        <span className={`data-chip ${dias != null && dias >= 7 && col !== 'cliente' ? 'data-chip--atrasado' : ''}`}>
                          {dias === 0 ? 'hoje' : dias === 1 ? 'há 1 dia' : `há ${dias ?? '-'} dias`}
                        </span>
                        <span className="data-chip" title="De onde a pessoa veio">
                          via {p.origemPrimeira || p.fonte}
                        </span>
                        {p.abreEmails && <span className="data-chip data-chip--perto">abre os e-mails</span>}
                        {p.consentimento === false && (
                          <span className="data-chip funil-chip-nao" title="Recusou e-mails no site (LGPD)">
                            sem e-mail
                          </span>
                        )}
                        {p.tags.map((t) => (
                          <span key={t} className="data-chip funil-chip-tag">
                            {t}
                          </span>
                        ))}
                      </div>
                      <div className="funil-card__acoes" data-nao-arrasta>
                        <button
                          className="btn-mini btn-mini--whats"
                          disabled={!p.whatsapp}
                          onClick={() => abrirWhatsApp(p.whatsapp, mensagemDaEtapa(p, col, cfg), p.nome)}
                        >
                          WhatsApp
                        </button>
                        <button className="btn-mini" onClick={() => aoAbrirPessoa(p)}>
                          Histórico
                        </button>
                        <button className="btn-mini" onClick={() => navigate(`/leads?id=${encodeURIComponent(p.principal.id)}`)}>
                          Ficha
                        </button>
                        <select
                          className="funil-card__mover"
                          aria-label={`Mudar a etapa de ${p.nome}`}
                          value={col}
                          onChange={(e) => aoMudarEtapa(p, e.target.value as EtapaFunil)}
                        >
                          {ETAPAS.map((e) => (
                            <option key={e.valor} value={e.valor}>
                              {e.rotulo}
                            </option>
                          ))}
                        </select>
                      </div>
                    </article>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}

// ============================================================================
// NÚMEROS
// ============================================================================

type Periodo = 30 | 90 | 0

function Numeros({ pessoas }: { pessoas: Pessoa[] }) {
  const [periodo, setPeriodo] = useState<Periodo>(() => lerPref<Periodo>('ka.funil.periodo', 90))

  const doPeriodo = useMemo(() => {
    if (!periodo) return pessoas
    const corte = Date.now() - periodo * 86400000
    return pessoas.filter((p) => new Date(p.primeiro_em).getTime() >= corte)
  }, [pessoas, periodo])

  const alcancaram = CAMINHO.map((_, i) => doPeriodo.filter((p) => p.alcance >= i).length)
  const base = alcancaram[0] || 1
  const paraChamar = doPeriodo.filter((p) => p.etapa === 'entrou').length
  const parados = doPeriodo.filter(
    (p) => ['conversa', 'sessao', 'proposta'].includes(p.etapa) && (diasDesde(p.desde) ?? 0) >= 7,
  ).length
  const agoraNao = doPeriodo.filter((p) => p.etapa === 'agora_nao').length

  // De onde vem a gente, e quem de cada origem avança.
  const porFonte = useMemo(() => {
    const m = new Map<string, { n: number; sessao: number; cliente: number }>()
    for (const p of doPeriodo) {
      const x = m.get(p.fonte) ?? { n: 0, sessao: 0, cliente: 0 }
      x.n++
      if (p.alcance >= CAMINHO.indexOf('sessao')) x.sessao++
      if (p.alcance >= CAMINHO.indexOf('cliente')) x.cliente++
      m.set(p.fonte, x)
    }
    return Array.from(m.entries()).sort((a, b) => b[1].n - a[1].n)
  }, [doPeriodo])

  const porFerramenta = useMemo(() => {
    const m = new Map<string, { n: number; cliente: number }>()
    for (const p of doPeriodo) {
      const k = rotuloFerramentas(p)
      const x = m.get(k) ?? { n: 0, cliente: 0 }
      x.n++
      if (p.alcance >= CAMINHO.indexOf('cliente')) x.cliente++
      m.set(k, x)
    }
    return Array.from(m.entries()).sort((a, b) => b[1].n - a[1].n)
  }, [doPeriodo])

  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '-')

  return (
    <>
      <div className="chips funil-periodo">
        {([30, 90, 0] as Periodo[]).map((d) => (
          <button
            key={d}
            className={`chip ${periodo === d ? 'chip--on' : ''}`}
            onClick={() => {
              setPeriodo(d)
              gravarPref('ka.funil.periodo', d)
            }}
          >
            {d ? `Últimos ${d} dias` : 'Desde o início'}
          </button>
        ))}
      </div>

      <div className="fin-cards">
        <div className="fin-card">
          <div className="fin-card__quem">Entraram no funil</div>
          <div className="fin-card__valor">{doPeriodo.length}</div>
          <div className="fin-card__mensal">{paraChamar} ainda na etapa "Entrou"</div>
        </div>
        <div className="fin-card">
          <div className="fin-card__quem">Viraram clientes</div>
          <div className="fin-card__valor">{alcancaram[4]}</div>
          <div className="fin-card__mensal">{pct(alcancaram[4], doPeriodo.length)} de quem entrou</div>
        </div>
        <div className="fin-card">
          <div className="fin-card__quem">Parados há 7+ dias</div>
          <div className="fin-card__valor">{parados}</div>
          <div className="fin-card__mensal">em conversa, sessão ou proposta</div>
        </div>
        <div className="fin-card">
          <div className="fin-card__quem">Agora não</div>
          <div className="fin-card__valor">{agoraNao}</div>
          <div className="fin-card__mensal">seguem recebendo conteúdo</div>
        </div>
      </div>

      <section className="card funil-bloco">
        <h3>Até onde as pessoas chegam</h3>
        <p className="funil-nota">
          Cada barra conta quem chegou PELO MENOS até aquela etapa. A porcentagem da direita é quanto passou da
          etapa anterior para esta: o menor número mostra onde o funil trava.
        </p>
        <div className="funil-barras">
          {CAMINHO.map((e, i) => (
            <div key={e} className="funil-linha">
              <div className="funil-linha__nome">{rotuloEtapa(e)}</div>
              <div className="funil-linha__trilho">
                <span className={`funil-linha__fill etapa-fill--${e}`} style={{ width: `${(alcancaram[i] / base) * 100}%` }} />
              </div>
              <div className="funil-linha__n">{alcancaram[i]}</div>
              <div className="funil-linha__taxa">{i === 0 ? '' : pct(alcancaram[i], alcancaram[i - 1])}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card funil-bloco">
        <h3>De onde vêm</h3>
        <p className="funil-nota">
          A origem vem das etiquetas do link (utm_source) ou da página do site. Use links com etiqueta nos
          anúncios, na bio e nos e-mails para saber o que traz cliente, não só lead.
        </p>
        {porFonte.length === 0 ? (
          <p className="funil-nota">Ninguém neste período.</p>
        ) : (
          <table className="tabela">
            <thead>
              <tr>
                <th>Origem</th>
                <th>Pessoas</th>
                <th>Chegaram à sessão</th>
                <th>Viraram clientes</th>
              </tr>
            </thead>
            <tbody>
              {porFonte.map(([f, x]) => (
                <tr key={f}>
                  <td className="cel-nome" data-label="Origem">{f}</td>
                  <td data-label="Pessoas">{x.n}</td>
                  <td data-label="Chegaram à sessão">
                    {x.sessao} <span className="funil-nota">({pct(x.sessao, x.n)})</span>
                  </td>
                  <td data-label="Viraram clientes">
                    {x.cliente} <span className="funil-nota">({pct(x.cliente, x.n)})</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card funil-bloco">
        <h3>Por ferramenta do site</h3>
        <table className="tabela">
          <thead>
            <tr>
              <th>Ferramenta</th>
              <th>Pessoas</th>
              <th>Viraram clientes</th>
            </tr>
          </thead>
          <tbody>
            {porFerramenta.map(([f, x]) => (
              <tr key={f}>
                <td className="cel-nome" data-label="Ferramenta">{f}</td>
                <td data-label="Pessoas">{x.n}</td>
                <td data-label="Viraram clientes">
                  {x.cliente} <span className="funil-nota">({pct(x.cliente, x.n)})</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}

// ============================================================================
// E-MAILS · MAILERLITE
// ============================================================================

function Emails({
  pessoas,
  cfg,
  aoSalvar,
}: {
  pessoas: Pessoa[]
  cfg: ConfigFunil
  aoSalvar: (c: ConfigFunil, aviso?: string) => void
}) {
  const { session, signInGoogle } = useAuth()
  const { mostrar } = useToast()
  const [grupos, setGrupos] = useState<GrupoML[] | null>(null)
  const [campanhas, setCampanhas] = useState<CampanhaML[] | null>(null)
  const [problema, setProblema] = useState<{ msg: string; codigo: string } | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [sincronizando, setSincronizando] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    setCarregando(true)
    setProblema(null)
    try {
      const [g, c] = await Promise.all([mailerlite.grupos(), mailerlite.campanhas()])
      setGrupos(g)
      setCampanhas(c)
    } catch (e) {
      setProblema({
        msg: e instanceof Error ? e.message : String(e),
        codigo: e instanceof ErroML ? e.codigo : 'outro',
      })
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    if (session) void carregar()
  }, [session, carregar])

  async function sincronizarTodos() {
    const alvo = pessoas.filter((p) => cfg.grupos[p.etapa] && podeReceberEmail(p))
    if (!alvo.length) {
      mostrar('Ninguém para enviar: escolha os grupos das etapas primeiro.', 'info')
      return
    }
    const ok = await confirmar(
      `Enviar ${alvo.length} ${alvo.length === 1 ? 'pessoa' : 'pessoas'} para o grupo da etapa em que cada uma está? ` +
        'Se o grupo tiver uma automação ligada no MailerLite, ela começa para essas pessoas.',
      { confirmar: 'Enviar' },
    )
    if (!ok) return
    let feitos = 0
    let falhas = 0
    for (const p of alvo) {
      setSincronizando(`${feitos + falhas + 1} de ${alvo.length}`)
      try {
        await mailerlite.mover(p.email, p.nome, cfg.grupos[p.etapa] || null, null)
        feitos++
      } catch {
        falhas++
      }
      await new Promise((r) => setTimeout(r, 600)) // o MailerLite aceita ~120 pedidos/min
    }
    setSincronizando(null)
    mostrar(`${feitos} enviados ao MailerLite${falhas ? `, ${falhas} com erro` : ''}.`, falhas ? 'erro' : 'ok')
    void carregar()
  }

  if (!session) {
    return (
      <div className="card funil-bloco">
        <h3>Conectar o MailerLite</h3>
        <p>
          Para ver os grupos e as campanhas, e para o funil colocar as pessoas nos grupos certos, entre com o seu
          login do Google. É só uma vez neste aparelho.
        </p>
        <p style={{ marginTop: '0.9rem' }}>
          <button className="btn" onClick={() => void signInGoogle()}>
            Entrar com o Google
          </button>
        </p>
      </div>
    )
  }

  return (
    <>
      <section className="card funil-bloco">
        <h3>Como o e-mail funciona no funil</h3>
        <ol className="funil-passos">
          <li>Aqui embaixo, você escolhe um grupo do MailerLite para cada etapa.</li>
          <li>
            No MailerLite, cada grupo ganha uma automação com o gatilho <strong>"Quando o assinante entra no
            grupo"</strong> (os e-mails da sequência ficam lá).
          </li>
          <li>Ao arrastar a pessoa de etapa no Quadro, ela entra no grupo novo e a sequência começa sozinha.</li>
        </ol>
        <p className="funil-nota">
          Quem respondeu "não" ao consentimento no site nunca é enviado para a lista de e-mails.
        </p>
      </section>

      {carregando && <p className="funil-nota">Falando com o MailerLite…</p>}

      {problema && (
        <div className="card funil-bloco funil-alerta">
          {problema.codigo === 'sem_chave' ? (
            <>
              <h3>Falta colocar a chave do MailerLite no Netlify</h3>
              <ol className="funil-passos">
                <li>
                  No MailerLite: <strong>Integrations → API → Generate new token</strong>. Dê o nome "Funil KA" e
                  copie a chave.
                </li>
                <li>
                  No Netlify, projeto <strong>estudio-marca-ka</strong>: Project configuration → Environment variables
                  → Add a variable. Nome: <strong>MAILERLITE_API_KEY</strong>. Valor: a chave.
                </li>
                <li>Em Deploys, clique em "Trigger deploy". Depois volte aqui e toque em "Tentar de novo".</li>
              </ol>
            </>
          ) : (
            <>
              <h3>Não consegui falar com o MailerLite</h3>
              <p>{problema.msg}</p>
            </>
          )}
          <p style={{ marginTop: '0.8rem' }}>
            <button className="btn--ghost" onClick={() => void carregar()}>
              Tentar de novo
            </button>
          </p>
        </div>
      )}

      {grupos && (
        <section className="card funil-bloco">
          <h3>Grupo de cada etapa</h3>
          <div className="funil-mapa">
            {ETAPAS.map((e) => (
              <label key={e.valor} className="funil-mapa__linha">
                <span className="funil-mapa__etapa">
                  <strong>{e.rotulo}</strong>
                  <span className="funil-nota">{e.dica}</span>
                </span>
                <select
                  value={cfg.grupos[e.valor] ?? ''}
                  onChange={(ev) =>
                    aoSalvar({ ...cfg, grupos: { ...cfg.grupos, [e.valor]: ev.target.value } }, 'Grupo salvo.')
                  }
                >
                  <option value="">Nenhum grupo</option>
                  {grupos.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nome} ({g.ativos})
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <label className="funil-check" style={{ marginTop: '0.9rem' }}>
            <input
              type="checkbox"
              checked={cfg.tirarDoAnterior}
              onChange={(e) => aoSalvar({ ...cfg, tirarDoAnterior: e.target.checked })}
            />
            <span>Ao mudar de etapa, tirar a pessoa do grupo da etapa anterior (a sequência antiga para)</span>
          </label>
          <p style={{ marginTop: '0.9rem' }}>
            <button className="btn--ghost" disabled={!!sincronizando} onClick={() => void sincronizarTodos()}>
              {sincronizando ? `Enviando ${sincronizando}…` : '⤴ Enviar todos para os grupos das etapas'}
            </button>
          </p>
        </section>
      )}

      {grupos && grupos.length > 0 && (
        <section className="card funil-bloco">
          <h3>Seus grupos no MailerLite</h3>
          <table className="tabela">
            <thead>
              <tr>
                <th>Grupo</th>
                <th>Inscritos</th>
                <th>Abertura</th>
                <th>Cliques</th>
              </tr>
            </thead>
            <tbody>
              {grupos.map((g) => (
                <tr key={g.id}>
                  <td className="cel-nome" data-label="Grupo">{g.nome}</td>
                  <td data-label="Inscritos">{g.ativos}</td>
                  <td data-label="Abertura">{g.abertura || '-'}</td>
                  <td data-label="Cliques">{g.cliques || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {campanhas && (
        <section className="card funil-bloco">
          <h3>Últimas campanhas enviadas</h3>
          {campanhas.length === 0 ? (
            <p className="funil-nota">Nenhuma campanha enviada ainda.</p>
          ) : (
            <table className="tabela">
              <thead>
                <tr>
                  <th>Campanha</th>
                  <th>Enviada</th>
                  <th>Enviados</th>
                  <th>Abertura</th>
                  <th>Cliques</th>
                </tr>
              </thead>
              <tbody>
                {campanhas.map((c) => (
                  <tr key={c.id}>
                    <td className="cel-nome" data-label="Campanha">
                      {c.assunto || c.nome}
                    </td>
                    <td data-label="Enviada">{c.enviada_em ? formatarData(c.enviada_em.slice(0, 10)) : '-'}</td>
                    <td data-label="Enviados">{c.enviados}</td>
                    <td data-label="Abertura">{c.abertura || '-'}</td>
                    <td data-label="Cliques">{c.cliques || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </>
  )
}

// ============================================================================
// WHATSAPP
// ============================================================================

function WhatsApp({ cfg, aoSalvar }: { cfg: ConfigFunil; aoSalvar: (c: ConfigFunil) => void }) {
  const [rascunho, setRascunho] = useState<Partial<Record<EtapaFunil, string>>>(cfg.mensagens)
  useEffect(() => setRascunho(cfg.mensagens), [cfg.mensagens])
  const mudou = ETAPAS.some((e) => (rascunho[e.valor] ?? '') !== (cfg.mensagens[e.valor] ?? ''))

  return (
    <>
      <section className="card funil-bloco">
        <h3>Mensagem pronta de cada etapa</h3>
        <p className="funil-nota">
          É o texto que abre quando você toca em "WhatsApp" no cartão. Use {'{nome}'}, {'{negocio}'} e{' '}
          {'{resultado}'} para personalizar. Deixe em branco para usar o texto padrão (mostrado em cinza). Na
          etapa "Entrou", o padrão já cita o resultado do teste da pessoa.
        </p>
        <div className="funil-msgs">
          {ETAPAS.map((e) => (
            <label key={e.valor} className="funil-msg">
              <strong>{e.rotulo}</strong>
              <textarea
                rows={5}
                value={rascunho[e.valor] ?? ''}
                placeholder={MENSAGENS_PADRAO[e.valor] || 'Padrão: a mensagem com o resultado do teste ou do formulário.'}
                onChange={(ev) => setRascunho({ ...rascunho, [e.valor]: ev.target.value })}
              />
            </label>
          ))}
        </div>
        <p style={{ marginTop: '0.9rem' }}>
          <button className="btn" disabled={!mudou} onClick={() => aoSalvar({ ...cfg, mensagens: rascunho })}>
            Salvar mensagens
          </button>
        </p>
      </section>

      <section className="card funil-bloco">
        <h3>
          Conexão oficial do WhatsApp <span className="badge badge--cinza">próximo passo</span>
        </h3>
        <p>
          Hoje o botão abre o seu WhatsApp com a mensagem pronta e você envia. Com a conexão oficial (API da Meta,
          pela 360dialog, no mesmo número, sem perder o app do celular), as mensagens de lembrete saem sozinhas e a
          IA responde em minutos quem veio do funil.
        </p>
        <ol className="funil-passos">
          <li>Atualizar o app WhatsApp Business no celular.</li>
          <li>Ligar o WhatsApp à página da KA no Facebook (Ferramentas comerciais → Facebook e Instagram).</li>
          <li>Conferir o acesso de administradora no Gerenciador de Negócios da Meta.</li>
          <li>Criar a conta na 360dialog e escolher "usar o app que já tenho" (coexistência).</li>
          <li>Gerar a chave da 360dialog e colar no Netlify deste app (não mande a chave por mensagem).</li>
        </ol>
        <p className="funil-nota">
          Regra que já fica combinada: a IA só fala com quem está no funil. Amigos, clientes antigos e qualquer outra
          pessoa continuam só com você.
        </p>
      </section>
    </>
  )
}
