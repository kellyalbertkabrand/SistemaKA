import { useEffect, useMemo, useState } from 'react'
import { logosDaMarca, TAMANHOS_LOGO, type VersaoLogo } from '../templates/logos'
import { canvasDoLogo, canvasParaPng, pdfDoCanvas, svgDoLogo } from '../lib/exportarLogo'

type Arquivos = { png: string; pdf: string | null; svg: string | null }

/** Qual arquivo serve de origem para a cor escolhida. */
function origemDe(
  v: VersaoLogo,
  cor: string | null,
): { arquivo: string; vetor?: string; recorte?: VersaoLogo['recorte'] } {
  if (!cor && v.original) return { arquivo: v.original }
  // O `recorte` só vale para o vetor (é um pedaço do viewBox): é assim que uma
  // prancha com três lockups devolve UM logo.
  return { arquivo: v.fonte ?? v.original ?? '', vetor: v.vetor, recorte: v.recorte }
}

/** Dá para trocar a cor? Só quando temos o vetor ou um arquivo de uma cor só. */
function temCores(v: VersaoLogo): boolean {
  return Boolean(v.vetor || v.fonte)
}

export function BaixarLogo({ slug }: { slug: string }) {
  const marca = logosDaMarca(slug)
  const versoes = useMemo(() => marca?.versoes ?? [], [marca])

  const [versaoId, setVersaoId] = useState(versoes[0]?.id ?? '')
  const versao = versoes.find((v) => v.id === versaoId) ?? versoes[0]

  const cores = marca?.cores ?? []
  // 'original' = o arquivo como o designer entregou (sem repintar).
  const [corValor, setCorValor] = useState<string>(() =>
    versoes[0] && temCores(versoes[0]) ? (cores[0]?.valor ?? 'original') : 'original',
  )
  const [tamanho, setTamanho] = useState(TAMANHOS_LOGO[1].valor)

  const podeCor = versao ? temCores(versao) : false
  const temOriginal = Boolean(versao?.original)
  const corAtual = !podeCor || corValor === 'original' ? null : (cores.find((c) => c.valor === corValor)?.hex ?? null)

  const [arquivos, setArquivos] = useState<Arquivos | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  // Ao trocar de versão, mantém a cor se ela continua fazendo sentido.
  useEffect(() => {
    if (!versao) return
    if (!temCores(versao)) setCorValor('original')
    else if (corValor === 'original' && !versao.original) setCorValor(cores[0]?.valor ?? 'original')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versaoId])

  // Os arquivos ficam PRONTOS antes do clique, e os botões são links de
  // verdade. No iPhone, um download disparado por JavaScript depois de um
  // `await` é ignorado pelo Safari (mesma regra do "Baixar em Excel").
  useEffect(() => {
    if (!versao) return
    let vivo = true
    const urls: string[] = []
    setArquivos(null)
    setErro(null)

    ;(async () => {
      const origem = origemDe(versao, corAtual)
      if (!origem.arquivo && !origem.vetor) throw new Error('Esta versão não tem arquivo.')
      const canvas = await canvasDoLogo(origem, { cor: corAtual, largura: tamanho })
      const png = URL.createObjectURL(await canvasParaPng(canvas))
      urls.push(png)

      let pdf: string | null = null
      try {
        pdf = URL.createObjectURL(await pdfDoCanvas(canvas))
        urls.push(pdf)
      } catch {
        pdf = null // navegador sem CompressionStream: o PNG continua valendo
      }

      let svg: string | null = null
      if (versao.vetor) {
        svg = URL.createObjectURL(await svgDoLogo(versao.vetor, corAtual, versao.recorte))
        urls.push(svg)
      }

      if (!vivo) return
      setArquivos({ png, pdf, svg })
    })().catch((e) => {
      if (vivo) setErro(e instanceof Error ? e.message : String(e))
    })

    return () => {
      vivo = false
      urls.forEach((u) => URL.revokeObjectURL(u))
    }
  }, [versao, corAtual, tamanho])

  if (!marca || versoes.length === 0) {
    return (
      <div className="card">
        <h3>Esta marca ainda não tem arquivo de logotipo no sistema.</h3>
        <p>
          Me mande os arquivos do logotipo (PNG com fundo transparente, ou o vetor em SVG) que eu
          coloco aqui — aí o download passa a funcionar como nas outras marcas.
        </p>
      </div>
    )
  }

  const nomeBase = `${marca.prefixo}-${versao.id}-${corAtual ? corValor : 'original'}`

  return (
    <div className="logo-baixar">
      <div className="logo-baixar__palco">
        <div className="logo-baixar__xadrez">
          {arquivos ? (
            <img src={arquivos.png} alt={`Logotipo ${versao.rotulo}`} />
          ) : (
            <span className="logo-baixar__esperando">{erro ? '—' : 'Preparando…'}</span>
          )}
        </div>
        <p className="logo-baixar__legenda">
          O xadrez é só para você enxergar o fundo transparente — ele não sai no arquivo.
        </p>
      </div>

      <div className="logo-baixar__controles">
        <div className="field">
          <label htmlFor="logo-versao">Versão do logotipo</label>
          <select id="logo-versao" value={versao.id} onChange={(e) => setVersaoId(e.target.value)}>
            {versoes.map((v) => (
              <option key={v.id} value={v.id}>
                {v.rotulo}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Cor</label>
          <div className="logo-cores">
            {temOriginal && (
              <button
                type="button"
                className={`logo-cor logo-cor--orig${corValor === 'original' ? ' logo-cor--on' : ''}`}
                onClick={() => setCorValor('original')}
              >
                Original
              </button>
            )}
            {podeCor &&
              cores.map((c) => (
                <button
                  key={c.valor}
                  type="button"
                  className={`logo-cor${corValor === c.valor ? ' logo-cor--on' : ''}`}
                  onClick={() => setCorValor(c.valor)}
                  title={c.rotulo}
                >
                  <span className="logo-cor__bola" style={{ background: c.hex }} />
                  {c.rotulo}
                </button>
              ))}
            {!podeCor && !temOriginal && <p className="logo-baixar__nota">Esta versão sai como o original.</p>}
          </div>
          {!podeCor && temOriginal && (
            <p className="logo-baixar__nota">
              Esta versão tem mais de uma cor no desenho, então sai sempre como o original — repintar
              achataria o degradê.
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="logo-tamanho">Tamanho do PNG</label>
          <select
            id="logo-tamanho"
            value={tamanho}
            onChange={(e) => setTamanho(Number(e.target.value))}
          >
            {TAMANHOS_LOGO.map((t) => (
              <option key={t.valor} value={t.valor}>
                {t.rotulo}
              </option>
            ))}
          </select>
        </div>

        {erro && <p className="erro-msg">{erro}</p>}

        <div className="logo-baixar__botoes">
          {arquivos ? (
            <>
              <a className="btn" href={arquivos.png} download={`${nomeBase}.png`}>
                ⤓ PNG transparente
              </a>
              {arquivos.pdf && (
                <a className="btn--voltar" href={arquivos.pdf} download={`${nomeBase}.pdf`}>
                  ⤓ PDF
                </a>
              )}
              {arquivos.svg && (
                <a className="btn--voltar" href={arquivos.svg} download={`${nomeBase}.svg`}>
                  ⤓ SVG (vetor)
                </a>
              )}
            </>
          ) : (
            !erro && <span className="btn--esperando">Preparando os arquivos…</span>
          )}
        </div>

        <p className="logo-baixar__nota">
          {versao.vetor
            ? 'O SVG é o vetor oficial: amplia o quanto quiser sem perder nada — é o arquivo para mandar à gráfica. O PDF leva o logo em alta resolução, bom para documentos e apresentações.'
            : 'O PDF leva o logo em alta resolução com fundo transparente, bom para documentos e apresentações. Para gráfica/letreiro, o ideal é o vetor original com o designer.'}
        </p>
      </div>
    </div>
  )
}
