import { useCallback, useEffect, useMemo, useState } from 'react'
import { useToast } from '../../components/Toast'
import { useAuth } from '../../context/AuthContext'
import { confirmar } from '../../lib/confirmar'
import { formatarData } from '../../lib/gestao'
import { abrirWhatsApp } from '../../lib/whatsapp'
import {
  ETAPAS,
  mailerlite,
  preencherMensagem,
  rotuloEtapa,
  rotuloOrigem,
  type EtapaFunil,
  type GrupoML,
  type Pessoa,
} from '../../lib/funil'
import {
  CONDICOES,
  MODELOS,
  TIPOS_PASSO,
  concluirTarefa,
  descreverGatilho,
  descreverPasso,
  eventosDaPessoa,
  excluirAutomacao,
  lerSinalMotor,
  ligarAutomacao,
  listarAtividade,
  listarAutomacoes,
  listarExecucoesAbertas,
  listarTarefas,
  passoNovo,
  rodarMotorAgora,
  salvarAutomacao,
  type Automacao,
  type CondicaoSe,
  type EventoFunil,
  type Execucao,
  type Gatilho,
  type Passo,
  type SinalMotor,
  type Tarefa,
  type TipoPasso,
} from '../../lib/funilMotor'

// ============================================================================
// FUNIL KA — as telas do "piloto automático":
//  • Hoje        — o que o motor deixou para a KA fazer (WhatsApp pronto e avisos);
//  • Automações  — montar, ligar e acompanhar as automações;
//  • PainelPessoa — de onde a pessoa veio, consentimento e linha do tempo.
// ============================================================================

/** "há 3 min", "há 2 h", "ontem"… */
function haQuanto(iso?: string | null): string {
  if (!iso) return '—'
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (isNaN(min)) return '—'
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.round(h / 24)
  return d === 1 ? 'ontem' : `há ${d} dias`
}

/** Daqui a quanto tempo (para "anda de novo em…"). */
function daquiA(iso?: string | null): string {
  if (!iso) return ''
  const min = Math.round((new Date(iso).getTime() - Date.now()) / 60000)
  if (min <= 5) return 'nos próximos minutos'
  if (min < 60) return `em ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `em ${h} h`
  const d = Math.round(h / 24)
  return d === 1 ? 'amanhã' : `em ${d} dias`
}

function pessoaDa(lista: Pessoa[], ids: string[]): Pessoa | undefined {
  return lista.find((p) => p.ids.some((id) => ids.includes(id)))
}

// ============================================================================
// SINAL DO MOTOR (usado em Hoje e Automações)
// ============================================================================

function SinalDoMotor({ aoRodar }: { aoRodar?: () => void }) {
  const { session, signInGoogle } = useAuth()
  const { mostrar } = useToast()
  const [sinal, setSinal] = useState<SinalMotor | null | undefined>(undefined)
  const [rodando, setRodando] = useState(false)

  const ler = useCallback(() => {
    lerSinalMotor()
      .then(setSinal)
      .catch(() => setSinal(null))
  }, [])
  useEffect(ler, [ler])

  async function rodar() {
    setRodando(true)
    try {
      const r = await rodarMotorAgora()
      const partes = [
        r.entradas + r.parados ? `${r.entradas + r.parados} entraram em automações` : '',
        r.execucoes ? `${r.execucoes} andaram um passo` : '',
        r.saidas ? `${r.saidas} saíram` : '',
      ].filter(Boolean)
      mostrar(partes.length ? `Motor rodou: ${partes.join(', ')}.` : 'Motor rodou: nada pendente agora.', r.erros ? 'erro' : 'ok')
      ler()
      aoRodar?.()
    } catch (e) {
      mostrar(e instanceof Error ? e.message : String(e), 'erro')
    } finally {
      setRodando(false)
    }
  }

  const ultima = sinal?.ultima_execucao
  const atrasado = ultima ? Date.now() - new Date(ultima).getTime() > 20 * 60000 : true
  return (
    <div className={`funil-motor ${sinal === undefined ? '' : atrasado ? 'funil-motor--parado' : 'funil-motor--ok'}`}>
      <span className="funil-motor__luz" aria-hidden />
      <span className="funil-motor__txt">
        {sinal === undefined
          ? 'Verificando o motor…'
          : ultima
            ? `Motor ligado · verificou ${haQuanto(ultima)}`
            : 'O motor ainda não rodou (começa sozinho depois da publicação)'}
        {ultima && atrasado && ' · parece parado'}
      </span>
      {session ? (
        <button className="btn-mini" disabled={rodando} onClick={() => void rodar()}>
          {rodando ? 'Rodando…' : 'Rodar agora'}
        </button>
      ) : (
        <button className="btn-mini" onClick={() => void signInGoogle()}>
          Entrar para rodar agora
        </button>
      )}
    </div>
  )
}

// ============================================================================
// HOJE
// ============================================================================

export function Hoje({
  pessoas,
  aoAbrirPessoa,
  aoMudarTotal,
}: {
  pessoas: Pessoa[]
  aoAbrirPessoa: (p: Pessoa) => void
  aoMudarTotal: (n: number) => void
}) {
  const { mostrar } = useToast()
  const [tarefas, setTarefas] = useState<Tarefa[] | null>(null)

  const carregar = useCallback(() => {
    listarTarefas()
      .then((t) => {
        setTarefas(t)
        aoMudarTotal(t.length)
      })
      .catch(() => setTarefas([]))
  }, [aoMudarTotal])
  useEffect(carregar, [carregar])

  async function concluir(t: Tarefa, como: 'enviada' | 'pulada' | 'vista') {
    setTarefas((ts) => {
      const novo = (ts ?? []).filter((x) => x.id !== t.id)
      aoMudarTotal(novo.length)
      return novo
    })
    try {
      await concluirTarefa(t, como)
    } catch {
      mostrar('Não consegui salvar. Tente de novo.', 'erro')
      carregar()
    }
  }

  const whats = (tarefas ?? []).filter((t) => t.tipo === 'whatsapp')
  const avisos = (tarefas ?? []).filter((t) => t.tipo === 'aviso')

  return (
    <>
      <SinalDoMotor aoRodar={carregar} />
      {tarefas === null && <p className="funil-nota">Carregando…</p>}
      {tarefas && tarefas.length === 0 && (
        <div className="card funil-bloco">
          <h3>Nada para hoje.</h3>
          <p>
            Quando uma automação deixar uma mensagem de WhatsApp pronta ou um aviso para você, aparece aqui. Monte as
            automações na aba "Automações".
          </p>
        </div>
      )}

      {avisos.length > 0 && (
        <section className="card funil-bloco">
          <h3>Avisos ({avisos.length})</h3>
          <div className="funil-tarefas">
            {avisos.map((t) => {
              const p = pessoaDa(pessoas, t.lead_ids)
              return (
                <article key={t.id} className="funil-tarefa funil-tarefa--aviso">
                  <div className="funil-tarefa__cab">
                    <strong>{p?.nome || t.nome || 'Pessoa'}</strong>
                    <span className="funil-tarefa__quando">{haQuanto(t.criada_em)}</span>
                  </div>
                  <p className="funil-tarefa__texto">{t.mensagem}</p>
                  {p && <p className="funil-tarefa__meta">Está em "{rotuloEtapa(p.etapa)}" · {t.automacao_nome}</p>}
                  <div className="funil-tarefa__acoes">
                    {p && (
                      <button className="btn-mini" onClick={() => aoAbrirPessoa(p)}>
                        Ver histórico
                      </button>
                    )}
                    <button className="btn-mini btn-mini--ok" onClick={() => void concluir(t, 'vista')}>
                      Ok, visto
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {whats.length > 0 && (
        <section className="card funil-bloco">
          <h3>WhatsApp para enviar ({whats.length})</h3>
          <p className="funil-nota">
            Toque em "Abrir WhatsApp", confira e envie. Depois toque em "Enviei" para tirar da lista.
          </p>
          <div className="funil-tarefas">
            {whats.map((t) => {
              const p = pessoaDa(pessoas, t.lead_ids)
              const texto = p
                ? preencherMensagem(t.mensagem, p)
                : preencherMensagem(t.mensagem, { nome: t.nome, negocio: '', valorReal: null, valorPercebido: null })
              return (
                <article key={t.id} className="funil-tarefa">
                  <div className="funil-tarefa__cab">
                    <strong>{p?.nome || t.nome}</strong>
                    <span className="funil-tarefa__quando">{haQuanto(t.criada_em)}</span>
                  </div>
                  <p className="funil-tarefa__meta">{t.automacao_nome}</p>
                  <pre className="funil-tarefa__msg">{texto}</pre>
                  <div className="funil-tarefa__acoes">
                    <button
                      className="btn-mini btn-mini--whats"
                      onClick={() => abrirWhatsApp(p?.whatsapp || t.whatsapp, texto, p?.nome || t.nome)}
                    >
                      Abrir WhatsApp
                    </button>
                    <button className="btn-mini btn-mini--ok" onClick={() => void concluir(t, 'enviada')}>
                      Enviei
                    </button>
                    <button className="btn-mini" onClick={() => void concluir(t, 'pulada')}>
                      Pular
                    </button>
                    {p && (
                      <button className="btn-mini" onClick={() => aoAbrirPessoa(p)}>
                        Histórico
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}
    </>
  )
}

// ============================================================================
// AUTOMAÇÕES
// ============================================================================

export function Automacoes({ pessoas, aoAbrirPessoa }: { pessoas: Pessoa[]; aoAbrirPessoa: (p: Pessoa) => void }) {
  const { mostrar } = useToast()
  const { session } = useAuth()
  const [autos, setAutos] = useState<Automacao[] | null>(null)
  const [abertas, setAbertas] = useState<Execucao[]>([])
  const [atividade, setAtividade] = useState<Execucao[]>([])
  const [editando, setEditando] = useState<(Omit<Automacao, 'id'> & { id?: string }) | null>(null)
  const [escolhendo, setEscolhendo] = useState(false)
  const [grupos, setGrupos] = useState<GrupoML[] | null>(null)

  const carregar = useCallback(async () => {
    try {
      const [a, ab, at] = await Promise.all([listarAutomacoes(), listarExecucoesAbertas(), listarAtividade()])
      setAutos(a)
      setAbertas(ab)
      setAtividade(at)
    } catch (e) {
      mostrar(`Não consegui carregar as automações: ${e instanceof Error ? e.message : ''}`, 'erro')
      setAutos([])
    }
  }, [mostrar])
  useEffect(() => {
    void carregar()
  }, [carregar])

  // Grupos do MailerLite para o passo de e-mail (só com login e chave).
  useEffect(() => {
    if (!session) return
    mailerlite
      .grupos()
      .then(setGrupos)
      .catch(() => setGrupos(null))
  }, [session])

  async function ligar(a: Automacao, on: boolean) {
    if (on && a.passos.length === 0) {
      mostrar('Adicione pelo menos um passo antes de ligar.', 'info')
      return
    }
    setAutos((xs) => (xs ?? []).map((x) => (x.id === a.id ? { ...x, ativa: on } : x)))
    try {
      const n = await ligarAutomacao(a, on)
      mostrar(
        on
          ? `"${a.nome}" ligada.${n ? ` ${n} ${n === 1 ? 'pessoa volta' : 'pessoas voltam'} de onde parou.` : ''}`
          : `"${a.nome}" desligada.${n ? ` ${n} ${n === 1 ? 'pessoa fica' : 'pessoas ficam'} em pausa.` : ''}`,
        'ok',
      )
      void carregar()
    } catch {
      mostrar('Não consegui salvar. Tente de novo.', 'erro')
      void carregar()
    }
  }

  async function apagar(a: Automacao) {
    const dentro = abertas.filter((x) => x.automacao_id === a.id).length
    const ok = await confirmar(
      `Apagar a automação "${a.nome}"?${dentro ? ` ${dentro} ${dentro === 1 ? 'pessoa sai' : 'pessoas saem'} dela.` : ''}`,
      { confirmar: 'Apagar', perigo: true },
    )
    if (!ok) return
    try {
      await excluirAutomacao(a)
      mostrar('Automação apagada.', 'ok')
      void carregar()
    } catch {
      mostrar('Não consegui apagar. Tente de novo.', 'erro')
    }
  }

  async function salvar(a: Omit<Automacao, 'id'> & { id?: string }, ligarJunto: boolean) {
    if (!a.nome.trim()) {
      mostrar('Dê um nome para a automação.', 'info')
      return
    }
    if (ligarJunto && a.passos.length === 0) {
      mostrar('Adicione pelo menos um passo antes de ligar.', 'info')
      return
    }
    const semGrupo = a.passos.find((p) => p.tipo === 'email_grupo' && !p.grupo)
    if (ligarJunto && semGrupo) {
      mostrar('Escolha o grupo do MailerLite no passo de e-mail (ou tire esse passo).', 'info')
      return
    }
    try {
      const jaEstava = !!a.id && !!autos?.find((x) => x.id === a.id)?.ativa
      const id = await salvarAutomacao({ ...a, ativa: a.ativa })
      if (ligarJunto && !jaEstava) await ligarAutomacao({ ...(a as Automacao), id }, true)
      mostrar(ligarJunto ? 'Automação salva e ligada.' : 'Automação salva.', 'ok')
      setEditando(null)
      void carregar()
    } catch (e) {
      mostrar(`Não consegui salvar: ${e instanceof Error ? e.message : ''}`, 'erro')
    }
  }

  if (editando) {
    return (
      <EditorAutomacao
        inicial={editando}
        grupos={grupos}
        abertas={abertas.filter((x) => editando.id && x.automacao_id === editando.id)}
        aoSalvar={(a, l) => void salvar(a, l)}
        aoCancelar={() => setEditando(null)}
      />
    )
  }

  return (
    <>
      <SinalDoMotor aoRodar={() => void carregar()} />

      <section className="card funil-bloco">
        <div className="funil-bloco__cab">
          <h3>Automações</h3>
          <button className="btn" onClick={() => setEscolhendo((v) => !v)}>
            {escolhendo ? 'Fechar' : '+ Nova automação'}
          </button>
        </div>
        <p className="funil-nota">
          Cada automação começa sozinha quando algo acontece (alguém fez o teste, mudou de etapa, ficou parado) e
          segue os passos, mesmo com o Estúdio fechado. O motor verifica a cada 5 minutos.
        </p>

        {escolhendo && (
          <div className="funil-modelos">
            {MODELOS.map((m) => (
              <button
                key={m.chave}
                className="funil-modelo"
                onClick={() => {
                  setEscolhendo(false)
                  setEditando(m.criar())
                }}
              >
                <strong>{m.titulo}</strong>
                <span>{m.resumo}</span>
              </button>
            ))}
          </div>
        )}

        {autos === null && <p className="funil-nota">Carregando…</p>}
        {autos && autos.length === 0 && !escolhendo && (
          <p>
            Nenhuma automação ainda. Toque em "+ Nova automação" e comece por um modelo pronto, como "Boas-vindas de
            quem fez o teste".
          </p>
        )}
        <div className="funil-autos">
          {(autos ?? []).map((a) => {
            const dentro = abertas.filter((x) => x.automacao_id === a.id)
            return (
              <article key={a.id} className={`funil-auto ${a.ativa ? 'funil-auto--on' : ''}`}>
                <div className="funil-auto__cab">
                  <strong>{a.nome}</strong>
                  <span className={`funil-pilula ${a.ativa ? 'funil-pilula--on' : ''}`}>{a.ativa ? 'Ligada' : 'Desligada'}</span>
                </div>
                <p className="funil-auto__gatilho">⚡ {descreverGatilho(a.gatilho)}</p>
                <ol className="funil-auto__passos">
                  {a.passos.slice(0, 4).map((p) => (
                    <li key={p.id}>{descreverPasso(p)}</li>
                  ))}
                  {a.passos.length > 4 && <li>…e mais {a.passos.length - 4}</li>}
                </ol>
                <p className="funil-auto__dentro">
                  {dentro.length === 0
                    ? 'Ninguém dentro agora.'
                    : `${dentro.length} ${dentro.length === 1 ? 'pessoa dentro' : 'pessoas dentro'} agora${
                        dentro.some((x) => x.status === 'pausada') ? ' (em pausa)' : ''
                      }.`}
                </p>
                <div className="funil-auto__acoes">
                  <button className={a.ativa ? 'btn--ghost' : 'btn'} onClick={() => void ligar(a, !a.ativa)}>
                    {a.ativa ? 'Desligar' : 'Ligar'}
                  </button>
                  <button className="btn--ghost" onClick={() => setEditando(a)}>
                    Editar
                  </button>
                  <button className="btn--ghost funil-perigo" onClick={() => void apagar(a)}>
                    Apagar
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {atividade.length > 0 && (
        <section className="card funil-bloco">
          <h3>O que o motor fez por último</h3>
          <ul className="funil-atividade">
            {atividade.map((x) => {
              const p = pessoaDa(pessoas, x.lead_ids ?? [])
              const ultimo = (x.historico ?? [])[(x.historico ?? []).length - 1]
              return (
                <li key={x.id}>
                  <button className="funil-atividade__quem" disabled={!p} onClick={() => p && aoAbrirPessoa(p)}>
                    {p?.nome || x.nome || 'Pessoa'}
                  </button>
                  <span className="funil-atividade__auto">{x.automacao_nome}</span>
                  <span className="funil-atividade__txt">
                    {ultimo?.texto ?? ''}
                    {x.status === 'ativa' && x.proxima_em ? ` · próximo passo ${daquiA(x.proxima_em)}` : ''}
                  </span>
                  <span className="funil-atividade__quando">{haQuanto(x.atualizada_em)}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </>
  )
}

// ---- Editor ------------------------------------------------------------------

function EditorAutomacao({
  inicial,
  grupos,
  abertas,
  aoSalvar,
  aoCancelar,
}: {
  inicial: Omit<Automacao, 'id'> & { id?: string }
  grupos: GrupoML[] | null
  abertas: Execucao[]
  aoSalvar: (a: Omit<Automacao, 'id'> & { id?: string }, ligar: boolean) => void
  aoCancelar: () => void
}) {
  const [a, setA] = useState(inicial)
  const [inserirEm, setInserirEm] = useState<number | null>(null)

  const mudarPasso = (i: number, p: Passo) => setA((x) => ({ ...x, passos: x.passos.map((y, j) => (j === i ? p : y)) }))
  const tirarPasso = (i: number) => setA((x) => ({ ...x, passos: x.passos.filter((_, j) => j !== i) }))
  const moverPasso = (i: number, d: -1 | 1) =>
    setA((x) => {
      const ps = [...x.passos]
      const j = i + d
      if (j < 0 || j >= ps.length) return x
      ;[ps[i], ps[j]] = [ps[j], ps[i]]
      return { ...x, passos: ps }
    })
  const inserir = (i: number, tipo: TipoPasso) => {
    setA((x) => {
      const ps = [...x.passos]
      ps.splice(i, 0, passoNovo(tipo))
      return { ...x, passos: ps }
    })
    setInserirEm(null)
  }

  // Quantas pessoas estão esperando em cada passo de espera.
  const esperandoEm = useMemo(() => {
    const m = new Map<number, number>()
    for (const x of abertas) if (x.passo > 0) m.set(x.passo - 1, (m.get(x.passo - 1) ?? 0) + 1)
    return m
  }, [abertas])

  return (
    <div className="funil-editor">
      <div className="funil-editor__topo">
        <button className="btn--ghost" onClick={aoCancelar}>
          ← Voltar
        </button>
        <span className="espaco" />
        <button className="btn--ghost" onClick={() => aoSalvar(a, false)}>
          Salvar
        </button>
        {!a.ativa && (
          <button className="btn" onClick={() => aoSalvar(a, true)}>
            Salvar e ligar
          </button>
        )}
      </div>

      <label className="funil-campo">
        <span>Nome da automação</span>
        <input value={a.nome} onChange={(e) => setA({ ...a, nome: e.target.value })} maxLength={80} />
      </label>

      {abertas.length > 0 && (
        <p className="funil-nota funil-alerta-leve">
          {abertas.length} {abertas.length === 1 ? 'pessoa está' : 'pessoas estão'} dentro desta automação. Se você tirar
          ou trocar passos de lugar, elas continuam pela posição em que estão.
        </p>
      )}

      <div className="funil-fluxo">
        <div className="funil-caixa funil-caixa--gatilho">
          <div className="funil-caixa__tit">⚡ Quando começa</div>
          <EditorGatilho g={a.gatilho} aoMudar={(g) => setA({ ...a, gatilho: g })} />
        </div>

        {a.passos.map((p, i) => (
          <div key={p.id} className="funil-fluxo__item">
            <Seta onInserir={() => setInserirEm(inserirEm === i ? null : i)} />
            {inserirEm === i && <EscolherPasso aoEscolher={(t) => inserir(i, t)} />}
            <div className={`funil-caixa funil-caixa--${p.tipo}`}>
              <div className="funil-caixa__tit">
                <span>
                  {i + 1}. {TIPOS_PASSO.find((t) => t.valor === p.tipo)?.rotulo}
                </span>
                {(esperandoEm.get(i) ?? 0) > 0 && (
                  <span className="funil-pilula funil-pilula--on">{esperandoEm.get(i)} aqui</span>
                )}
                <span className="espaco" />
                <button className="btn-icone" aria-label="Subir passo" disabled={i === 0} onClick={() => moverPasso(i, -1)}>
                  ↑
                </button>
                <button
                  className="btn-icone"
                  aria-label="Descer passo"
                  disabled={i === a.passos.length - 1}
                  onClick={() => moverPasso(i, 1)}
                >
                  ↓
                </button>
                <button className="btn-icone" aria-label="Tirar passo" onClick={() => tirarPasso(i)}>
                  ✕
                </button>
              </div>
              <EditorPasso p={p} grupos={grupos} aoMudar={(np) => mudarPasso(i, np)} />
            </div>
          </div>
        ))}

        <Seta />
        <div className="funil-caixa funil-caixa--fim">
          <div className="funil-caixa__tit">+ Próximo passo</div>
          <EscolherPasso aoEscolher={(t) => inserir(a.passos.length, t)} />
        </div>
      </div>

      <div className="funil-opcoes">
        <label className="funil-check">
          <input
            type="checkbox"
            checked={a.parar_se_mudar_etapa}
            onChange={(e) => setA({ ...a, parar_se_mudar_etapa: e.target.checked })}
          />
          <span>Tirar a pessoa da automação se ela mudar de etapa no meio do caminho</span>
        </label>
        <label className="funil-check">
          <input type="checkbox" checked={a.repetir} onChange={(e) => setA({ ...a, repetir: e.target.checked })} />
          <span>A mesma pessoa pode passar de novo depois de terminar</span>
        </label>
      </div>

      <div className="funil-editor__topo">
        <button className="btn--ghost" onClick={aoCancelar}>
          Cancelar
        </button>
        <span className="espaco" />
        <button className="btn--ghost" onClick={() => aoSalvar(a, false)}>
          Salvar
        </button>
        {!a.ativa && (
          <button className="btn" onClick={() => aoSalvar(a, true)}>
            Salvar e ligar
          </button>
        )}
      </div>
    </div>
  )
}

function Seta({ onInserir }: { onInserir?: () => void }) {
  return (
    <div className="funil-seta">
      <span aria-hidden>↓</span>
      {onInserir && (
        <button className="funil-seta__mais" onClick={onInserir} aria-label="Pôr um passo aqui">
          + passo aqui
        </button>
      )}
    </div>
  )
}

function EscolherPasso({ aoEscolher }: { aoEscolher: (t: TipoPasso) => void }) {
  return (
    <div className="funil-escolher">
      {TIPOS_PASSO.map((t) => (
        <button key={t.valor} className="funil-escolher__op" onClick={() => aoEscolher(t.valor)} title={t.dica}>
          <strong>{t.rotulo}</strong>
          <span>{t.dica}</span>
        </button>
      ))}
    </div>
  )
}

function SelEtapa({ valor, aoMudar }: { valor?: EtapaFunil; aoMudar: (e: EtapaFunil) => void }) {
  return (
    <select value={valor ?? 'entrou'} onChange={(e) => aoMudar(e.target.value as EtapaFunil)}>
      {ETAPAS.map((e) => (
        <option key={e.valor} value={e.valor}>
          {e.rotulo}
        </option>
      ))}
    </select>
  )
}

function EditorGatilho({ g, aoMudar }: { g: Gatilho; aoMudar: (g: Gatilho) => void }) {
  return (
    <div className="funil-caixa__corpo">
      <select
        value={g.tipo}
        onChange={(e) => {
          const t = e.target.value as Gatilho['tipo']
          aoMudar(
            t === 'novo_lead'
              ? { tipo: t, ferramenta: 'qualquer' }
              : t === 'entrou_etapa'
                ? { tipo: t, etapa: 'conversa' }
                : { tipo: t, etapa: 'conversa', dias: 7 },
          )
        }}
      >
        <option value="novo_lead">Alguém chega pelo site</option>
        <option value="entrou_etapa">A pessoa entra numa etapa</option>
        <option value="parado">A pessoa fica parada numa etapa</option>
      </select>
      {g.tipo === 'novo_lead' && (
        <select value={g.ferramenta} onChange={(e) => aoMudar({ ...g, ferramenta: e.target.value as typeof g.ferramenta })}>
          <option value="qualquer">pelo teste ou pelo formulário</option>
          <option value="teste">fez o teste (diagnóstico)</option>
          <option value="formulario">preencheu o formulário do projeto</option>
        </select>
      )}
      {g.tipo === 'entrou_etapa' && <SelEtapa valor={g.etapa} aoMudar={(etapa) => aoMudar({ ...g, etapa })} />}
      {g.tipo === 'parado' && (
        <div className="funil-linha">
          <SelEtapa valor={g.etapa} aoMudar={(etapa) => aoMudar({ ...g, etapa })} />
          <span>há</span>
          <input
            type="number"
            min={1}
            max={90}
            value={g.dias}
            onChange={(e) => aoMudar({ ...g, dias: Math.max(1, Number(e.target.value) || 1) })}
          />
          <span>dias</span>
        </div>
      )}
      <p className="funil-dica">{descreverGatilho(g)}.</p>
      {g.tipo === 'parado' && <p className="funil-dica">O motor procura quem está parado uma vez por dia, às 9h.</p>}
    </div>
  )
}

function EditorPasso({ p, grupos, aoMudar }: { p: Passo; grupos: GrupoML[] | null; aoMudar: (p: Passo) => void }) {
  switch (p.tipo) {
    case 'esperar':
      return (
        <div className="funil-caixa__corpo funil-linha">
          <input
            type="number"
            min={1}
            max={365}
            value={p.quantidade}
            onChange={(e) => aoMudar({ ...p, quantidade: Math.max(1, Number(e.target.value) || 1) })}
          />
          <select value={p.unidade} onChange={(e) => aoMudar({ ...p, unidade: e.target.value as typeof p.unidade })}>
            <option value="minutos">minutos</option>
            <option value="horas">horas</option>
            <option value="dias">dias</option>
          </select>
        </div>
      )
    case 'whatsapp':
      return (
        <div className="funil-caixa__corpo">
          <textarea rows={5} value={p.mensagem} onChange={(e) => aoMudar({ ...p, mensagem: e.target.value })} />
          <p className="funil-dica">
            Use {'{nome}'}, {'{negocio}'} e {'{resultado}'} para personalizar. A mensagem fica pronta na lista "Hoje" para
            você conferir e enviar (quando o WhatsApp oficial estiver ligado, poderá sair sozinha).
          </p>
        </div>
      )
    case 'email_grupo':
      return (
        <div className="funil-caixa__corpo">
          {grupos && grupos.length > 0 ? (
            <select
              value={p.grupo}
              onChange={(e) => {
                const g = grupos.find((x) => x.id === e.target.value)
                aoMudar({ ...p, grupo: e.target.value, grupo_nome: g?.nome ?? '' })
              }}
            >
              <option value="">Escolha o grupo…</option>
              {grupos.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nome} ({g.ativos})
                </option>
              ))}
            </select>
          ) : (
            <p className="funil-dica">
              {p.grupo
                ? `Grupo escolhido: ${p.grupo_nome || p.grupo}.`
                : 'Para escolher o grupo, entre com o Google e coloque a chave do MailerLite no Netlify (veja a aba E-mails).'}
            </p>
          )}
          <p className="funil-dica">
            No MailerLite, o grupo precisa ter uma automação com o gatilho "quando o assinante entra no grupo". Quem
            recusou e-mails no site nunca entra.
          </p>
        </div>
      )
    case 'mover':
      return (
        <div className="funil-caixa__corpo">
          <SelEtapa valor={p.etapa} aoMudar={(etapa) => aoMudar({ ...p, etapa })} />
        </div>
      )
    case 'avisar':
      return (
        <div className="funil-caixa__corpo">
          <input
            value={p.texto}
            placeholder="Ex.: Ligar para essa pessoa hoje"
            onChange={(e) => aoMudar({ ...p, texto: e.target.value })}
            maxLength={200}
          />
        </div>
      )
    case 'tag':
      return (
        <div className="funil-caixa__corpo">
          <input
            value={p.tag}
            placeholder="Ex.: quente"
            onChange={(e) => aoMudar({ ...p, tag: e.target.value })}
            maxLength={40}
          />
        </div>
      )
    case 'condicao': {
      const c = CONDICOES.find((x) => x.valor === p.se)
      return (
        <div className="funil-caixa__corpo">
          <div className="funil-linha">
            <span>Só continua se a pessoa</span>
            <select value={p.se} onChange={(e) => aoMudar({ ...p, se: e.target.value as CondicaoSe })}>
              {CONDICOES.map((x) => (
                <option key={x.valor} value={x.valor}>
                  {x.rotulo}
                </option>
              ))}
            </select>
            {c?.comEtapa && <SelEtapa valor={p.etapa} aoMudar={(etapa) => aoMudar({ ...p, etapa })} />}
          </div>
          <p className="funil-dica">Se não, a automação termina aqui para essa pessoa.</p>
        </div>
      )
    }
  }
}

// ============================================================================
// PAINEL DA PESSOA (origem, consentimento, linha do tempo)
// ============================================================================

interface LinhaTempo {
  em: string
  texto: string
  tipo: string
}

function linhasDosRegistros(p: Pessoa, eventos: EventoFunil[]): LinhaTempo[] {
  const out: LinhaTempo[] = []
  const movidosPorEvento = new Set(eventos.filter((e) => e.tipo === 'etapa').map((e) => e.em))
  for (const l of p.registros) {
    const form = /posicionamento/i.test(`${l.ferramenta ?? ''} ${l.origem ?? ''}`)
    const origem = rotuloOrigem(l.origem_primeira) || rotuloOrigem(l.utm_source ? { source: l.utm_source, medium: l.utm_medium } : null)
    const via = origem ? ` (via ${origem})` : ''
    if (l.criado_em) out.push({ em: l.criado_em, tipo: 'site', texto: form ? `Preencheu o formulário do projeto${via}` : `Fez o teste do site${via}` })
    for (const h of l.historico ?? [])
      if (h.data && h.data !== l.criado_em)
        out.push({ em: h.data, tipo: 'site', texto: `Fez o teste (entrega ${h.valor_real ?? '-'}% · enxerga ${h.valor_percebido ?? '-'}%)` })
    if (l.refez_em) out.push({ em: l.refez_em, tipo: 'site', texto: 'Refez o teste do site' })
    for (const h of l.funil_historico ?? [])
      if (!movidosPorEvento.has(h.em)) out.push({ em: h.em, tipo: 'etapa', texto: `Foi para "${rotuloEtapa(h.etapa)}"` })
  }
  const criacoes = p.registros.map((l) => new Date(l.criado_em).getTime()).filter((t) => !isNaN(t))
  for (const e of eventos) {
    // "Chegou pelo site" já aparece pela data do registro; o evento só entra
    // quando a pessoa usou outra ferramenta depois (mesmo registro atualizado).
    if (e.tipo === 'novo_lead' && criacoes.some((t) => Math.abs(t - new Date(e.em).getTime()) < 5 * 60000)) continue
    out.push({ em: e.em, tipo: e.tipo === 'novo_lead' ? 'site' : e.tipo, texto: e.texto })
  }
  // Tira repetidos (o mesmo registro pode aparecer pelo lead e pelo evento).
  const vistos = new Set<string>()
  return out
    .filter((x) => {
      const k = `${x.em.slice(0, 16)}|${x.texto}`
      if (vistos.has(k)) return false
      vistos.add(k)
      return true
    })
    .sort((a, b) => (b.em > a.em ? 1 : -1))
}

export function PainelPessoa({ p, aoFechar }: { p: Pessoa; aoFechar: () => void }) {
  const [eventos, setEventos] = useState<EventoFunil[] | null>(null)

  useEffect(() => {
    eventosDaPessoa(p)
      .then(setEventos)
      .catch(() => setEventos([]))
  }, [p])

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', k)
    return () => document.removeEventListener('keydown', k)
  }, [aoFechar])

  const linhas = eventos ? linhasDosRegistros(p, eventos) : []
  const consent =
    p.consentimento === true ? 'Aceitou receber e-mails' : p.consentimento === false ? 'Não aceitou e-mails (LGPD)' : 'Sem resposta sobre e-mails (registro antigo)'

  return (
    <div className="wa-overlay" onClick={(e) => e.target === e.currentTarget && aoFechar()}>
      <div className="wa-box funil-painel" role="dialog" aria-label={`Histórico de ${p.nome}`}>
        <div className="funil-painel__cab">
          <div>
            <div className="funil-painel__nome">{p.nome}</div>
            {p.negocio && <div className="funil-painel__negocio">{p.negocio}</div>}
          </div>
          <button className="btn-icone" aria-label="Fechar" onClick={aoFechar}>
            ✕
          </button>
        </div>

        <dl className="funil-painel__dados">
          <div>
            <dt>Etapa</dt>
            <dd>{rotuloEtapa(p.etapa)}</dd>
          </div>
          <div>
            <dt>Veio de</dt>
            <dd>
              {p.origemPrimeira || p.fonte}
              {p.origemUltima && p.origemUltima !== p.origemPrimeira ? ` · voltou por ${p.origemUltima}` : ''}
            </dd>
          </div>
          <div>
            <dt>E-mail</dt>
            <dd>
              {p.email || '—'}
              <br />
              <span className={`funil-consent ${p.consentimento === false ? 'funil-consent--nao' : p.consentimento ? 'funil-consent--sim' : ''}`}>
                {consent}
              </span>
            </dd>
          </div>
          <div>
            <dt>WhatsApp</dt>
            <dd>{p.whatsapp || '—'}</dd>
          </div>
          {p.tags.length > 0 && (
            <div>
              <dt>Etiquetas</dt>
              <dd>
                {p.tags.map((t) => (
                  <span key={t} className="data-chip">
                    {t}
                  </span>
                ))}
              </dd>
            </div>
          )}
        </dl>

        <h4 className="funil-painel__sub">Linha do tempo</h4>
        {eventos === null && <p className="funil-nota">Carregando…</p>}
        {eventos && (
          <ol className="funil-tempo">
            {linhas.map((l, i) => (
              <li key={i} className={`funil-tempo__item funil-tempo__item--${l.tipo}`}>
                <span className="funil-tempo__quando">{formatarData(l.em)} {l.em.length > 10 ? new Date(l.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                <span className="funil-tempo__txt">{l.texto}</span>
              </li>
            ))}
            {linhas.length === 0 && <li className="funil-nota">Sem registros ainda.</li>}
          </ol>
        )}
        <p className="funil-dica">
          Para trocar a etapa ou ver as respostas completas, use o quadro ou a ficha na aba Leads.
        </p>
      </div>
    </div>
  )
}

