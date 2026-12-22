import { useState } from 'react'
import { campoVisivel, valorEhVideo } from '../templates/types'
import type { Campo, ValoresPeca } from '../templates/types'
import { FORMAS } from '../templates/formas'
import { TEXTURAS_KA, estiloTextura } from '../templates/ka/texturas'
import { useToast } from './Toast'

interface Props {
  campos: Campo[]
  valores: ValoresPeca
  onSet: (id: string, valor: string | number) => void
  /** Prefixo para os `id` dos inputs (evita colisão quando há vários no mesmo DOM). */
  idPrefix?: string
}

// Renderiza os controles de formulário a partir dos campos declarados no template.
// Reutilizado pelo editor de peça única e pelo construtor de carrossel.
// Limites de tamanho de arquivo (megabytes).
export const MAX_VIDEO_MB = 200
export const MAX_IMAGEM_MB = 25

// Reduz a imagem para no máximo `maxDim` px (maior lado) e devolve um data URL
// JPEG. Fotos de celular são grandes demais para o export do Safari (a foto
// sumia do PNG); reduzidas, cabem e exportam sempre, sem perda visível.
export function reduzirImagem(file: File, maxDim: number, qualidade: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const escala = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight))
      const w = Math.max(1, Math.round(img.naturalWidth * escala))
      const h = Math.max(1, Math.round(img.naturalHeight * escala))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) return reject(new Error('sem canvas'))
      ctx.drawImage(img, 0, 0, w, h)
      resolve(canvas.toDataURL('image/jpeg', qualidade))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      // 'decode' = o NAVEGADOR não sabe abrir este arquivo (HEIC do iPhone no
      // Chrome, por exemplo). É diferente de a redução falhar com a imagem já
      // aberta — e quem chama precisa saber a diferença: guardar o original de
      // um arquivo que não abre deixa o card com uma foto INVISÍVEL.
      reject(new Error('decode'))
    }
    img.src = url
  })
}

/** O arquivo é HEIC/HEIF? (o formato que o iPhone usa por padrão). */
export function ehHeic(file: File): boolean {
  return /heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name)
}

/** A frase para quando o navegador não consegue abrir a foto escolhida. */
export function avisoFormato(file: File): string {
  return ehHeic(file)
    ? `"${file.name}" está em HEIC, o formato que o iPhone usa — e este ` +
        'navegador não abre. No iPhone, escolha a foto pelo app Fotos (não pelo Arquivos): ' +
        'ele manda em JPG. No computador, salve como JPG antes.'
    : `Não consegui abrir "${file.name}". Tente salvar como JPG ou PNG.`
}

export function CamposEditor({ campos, valores, onSet, idPrefix = '' }: Props) {
  const { mostrar } = useToast()
  // Vídeos que ainda estão decodificando (mostra "Carregando vídeo…" até o card
  // conseguir exibir). Um vídeo grande leva alguns segundos para o 1º quadro.
  const [carregandoVideo, setCarregandoVideo] = useState<Record<string, boolean>>({})
  async function handleImagem(id: string, file: File | undefined, aceitaVideo?: boolean) {
    if (!file) return
    const ehVideo = file.type.startsWith('video')
    // PORTA DE ENTRADA: o `accept` do input é só uma DICA — o iPhone (e o
    // "Procurar" do app Arquivos) deixa escolher vídeo num campo de foto. Sem
    // esta recusa, o vídeo entrava num card que desenha `<img>`: a arte ficava
    // vazia e o botão de baixar vídeo morria em "Este card não tem vídeo".
    if (ehVideo && !aceitaVideo) {
      mostrar(
        'Este modelo mostra só foto — o vídeo não apareceria no card. ' +
          'Escolha uma imagem, ou troque o modelo do card por um que aceite vídeo.',
        'erro',
      )
      return
    }
    const limite = ehVideo ? MAX_VIDEO_MB : MAX_IMAGEM_MB
    if (file.size > limite * 1024 * 1024) {
      mostrar(
        `Arquivo muito grande: ${(file.size / 1024 / 1024).toFixed(0)} MB. ` +
          `O máximo para ${ehVideo ? 'vídeo' : 'imagem'} é ${limite} MB. ` +
          (ehVideo ? 'Corte o vídeo (até ~60s) ou exporte em MP4 mais leve.' : ''),
        'erro',
      )
      return
    }
    // Guarda o TIPO para o app saber que é vídeo (independe da URL).
    onSet(`${id}_kind`, ehVideo ? 'video' : 'image')
    if (ehVideo) {
      // Vídeo: object URL (blob), aguenta arquivos grandes sem virar texto
      // gigante (data URL travava/estourava com gravações de tela).
      setCarregandoVideo((c) => ({ ...c, [id]: true }))
      onSet(id, URL.createObjectURL(file))
      // Rede de segurança: se por algum motivo o vídeo não disparar carregado/
      // erro, tira a mensagem sozinha depois de 30s (não deixa presa).
      setTimeout(() => setCarregandoVideo((c) => ({ ...c, [id]: false })), 30000)
    } else {
      // Imagem: reduz para no máx. 2600px e re-codifica (JPEG). Fotos de celular
      // têm vários MB; o data URL gigante fazia a FOTO SUMIR do PNG no iPhone
      // (limite de imagem embutida do Safari). Reduzida, exporta sempre.
      try {
        onSet(id, await reduzirImagem(file, 2600, 0.9))
      } catch (e) {
        // Se foi o NAVEGADOR que não abriu o arquivo, guardar o original
        // deixaria o card com uma foto invisível e nenhum aviso — era o que
        // acontecia com HEIC. Só caímos no original quando a imagem ABRE e foi
        // a redução que falhou.
        if (e instanceof Error && e.message === 'decode') {
          mostrar(avisoFormato(file), 'erro')
          return
        }
        const reader = new FileReader()
        reader.onload = () => onSet(id, reader.result as string)
        reader.readAsDataURL(file)
      }
    }
  }

  return (
    <>
      {campos.filter((c) => campoVisivel(c, valores)).map((c) => {
        const inputId = `${idPrefix}${c.id}`
        return (
          <div className="field" key={c.id}>
            <label htmlFor={inputId}>{c.label}</label>

            {c.tipo === 'texto' && (
              <>
                <input
                  id={inputId}
                  type="text"
                  value={String(valores[c.id] ?? '')}
                  placeholder={c.placeholder}
                  maxLength={c.maxLen}
                  onChange={(e) => onSet(c.id, e.target.value)}
                />
                {c.maxLen && (
                  <span className="contador-chars">
                    {String(valores[c.id] ?? '').length}/{c.maxLen}
                  </span>
                )}
              </>
            )}

            {c.tipo === 'textarea' && (
              <>
                <textarea
                  id={inputId}
                  rows={5}
                  value={String(valores[c.id] ?? '')}
                  placeholder={c.placeholder}
                  maxLength={c.maxLen}
                  onChange={(e) => onSet(c.id, e.target.value)}
                />
                {c.maxLen && (
                  <span className="contador-chars">
                    {String(valores[c.id] ?? '').length}/{c.maxLen}
                  </span>
                )}
              </>
            )}

            {c.tipo === 'estrelas' && (
              <div className="stars-input" role="radiogroup" aria-label={c.label}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={n <= Number(valores[c.id] ?? 0) ? 'on' : ''}
                    aria-label={`${n} estrela${n > 1 ? 's' : ''}`}
                    onClick={() => onSet(c.id, n)}
                  >
                    ★
                  </button>
                ))}
              </div>
            )}

            {c.tipo === 'select' && c.chips && (
              <div className="chips-grid">
                {c.opcoes.map((o) => {
                  const ativo = String(valores[c.id] ?? '') === o.valor
                  // Se o valor é uma proporção (ex.: 16:9), desenha o retângulo.
                  const m = /^(\d+):(\d+)$/.exec(o.valor)
                  const [lw, lh] = m ? [Number(m[1]), Number(m[2])] : [1, 1]
                  const base = 30
                  const rw = m ? (lw >= lh ? base : (base * lw) / lh) : base
                  const rh = m ? (lh >= lw ? base : (base * lh) / lw) : base
                  return (
                    <button
                      key={o.valor}
                      type="button"
                      className={`chip ${ativo ? 'on' : ''}`}
                      onClick={() => onSet(c.id, o.valor)}
                    >
                      {m && (
                        <span
                          className="chip__ratio"
                          style={{ width: `${rw}px`, height: `${rh}px` }}
                          aria-hidden
                        />
                      )}
                      <span className="chip__label">{o.rotulo}</span>
                    </button>
                  )
                })}
              </div>
            )}

            {c.tipo === 'select' && !c.chips && (
              <select
                id={inputId}
                value={String(valores[c.id] ?? '')}
                onChange={(e) => onSet(c.id, e.target.value)}
              >
                {c.opcoes.map((o) => (
                  <option key={o.valor} value={o.valor}>
                    {o.rotulo}
                  </option>
                ))}
              </select>
            )}

            {c.tipo === 'paleta' && (
              <div className="paleta-grid">
                {c.opcoes.map((o) => {
                  const ativo = String(valores[c.id] ?? '') === o.valor
                  return (
                    <button
                      key={o.valor}
                      type="button"
                      className={`paleta-swatch ${ativo ? 'on' : ''} ${o.cor ? '' : 'auto'}`}
                      title={o.rotulo}
                      aria-label={o.rotulo}
                      onClick={() => onSet(c.id, o.valor)}
                      style={o.cor ? { background: o.cor } : undefined}
                    >
                      {o.cor ? '' : 'A'}
                    </button>
                  )
                })}
              </div>
            )}

            {c.tipo === 'imagem' && (
              <div className="img-input">
                <input
                  id={inputId}
                  type="file"
                  accept={c.aceitaVideo ? 'image/*,video/*' : 'image/*'}
                  onChange={(e) => handleImagem(c.id, e.target.files?.[0], c.aceitaVideo)}
                />
                {/* Vídeo preso num campo que só mostra foto: acontece com o que
                    foi escolhido ANTES da recusa acima, ou quando se troca o
                    modelo do card por um que não faz vídeo. O card fica vazio
                    sem explicar; aqui explica e dá a saída. */}
                {!c.aceitaVideo && valorEhVideo(c.id, valores) && (
                  <p className="video-nao-cabe">
                    Tem um <strong>vídeo</strong> neste campo, e este modelo mostra só foto — por
                    isso o espaço aparece vazio.{' '}
                    <button
                      type="button"
                      className="btn btn--ghost btn--mini"
                      onClick={() => {
                        onSet(c.id, '')
                        onSet(`${c.id}_kind`, 'image')
                      }}
                    >
                      Tirar o vídeo
                    </button>
                  </p>
                )}
                {carregandoVideo[c.id] && (
                  <p className="video-carregando">
                    <span className="spin-mini" /> Carregando vídeo… ele aparece no card em instantes.
                  </p>
                )}
                {c.redimensionavel2d ? (
                  <div className="ajuste-foto tamanho-foto">
                    <label>Largura da área</label>
                    <input
                      type="range"
                      min={40}
                      max={140}
                      value={Number(valores[`${c.id}_larg`] ?? 100)}
                      onChange={(e) => onSet(`${c.id}_larg`, Number(e.target.value))}
                    />
                    <label>Altura da área</label>
                    <input
                      type="range"
                      min={40}
                      max={140}
                      value={Number(valores[`${c.id}_alt`] ?? 100)}
                      onChange={(e) => onSet(`${c.id}_alt`, Number(e.target.value))}
                    />
                  </div>
                ) : c.area ? (
                  <div className="ajuste-foto tamanho-foto">
                    <label>Tamanho da foto</label>
                    <input
                      type="range"
                      min={60}
                      max={120}
                      value={Number(valores[`${c.id}_area`] ?? 92)}
                      onChange={(e) => onSet(`${c.id}_area`, Number(e.target.value))}
                    />
                  </div>
                ) : null}
                {valores[c.id] && (
                  <>
                    {String(valores[`${c.id}_kind`]) === 'video' ||
                    String(valores[c.id]).startsWith('data:video') ? (
                      <video
                        className="img-preview"
                        src={String(valores[c.id])}
                        autoPlay
                        muted
                        loop
                        playsInline
                        onLoadedData={() => setCarregandoVideo((v) => ({ ...v, [c.id]: false }))}
                        onError={() => {
                          setCarregandoVideo((v) => ({ ...v, [c.id]: false }))
                          mostrar('Não consegui carregar este vídeo. Tente um .mp4 (H.264).', 'erro')
                        }}
                      />
                    ) : (
                      <img className="img-preview" src={String(valores[c.id])} alt="pré-visualização" />
                    )}
                    <div className="ajuste-foto">
                      <strong className="ajuste-foto__titulo">Enquadrar a foto</strong>
                      <label>Posição horizontal</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Number(valores[`${c.id}_x`] ?? 50)}
                        onChange={(e) => onSet(`${c.id}_x`, Number(e.target.value))}
                      />
                      <label>Posição vertical</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={Number(valores[`${c.id}_y`] ?? 50)}
                        onChange={(e) => onSet(`${c.id}_y`, Number(e.target.value))}
                      />
                      <label>Aproximar (zoom) — {Number(valores[`${c.id}_zoom`] ?? 100)}%</label>
                      <input
                        type="range"
                        min={100}
                        max={300}
                        value={Number(valores[`${c.id}_zoom`] ?? 100)}
                        onChange={(e) => onSet(`${c.id}_zoom`, Number(e.target.value))}
                      />
                      <p className="ajuste-foto__dica">
                        Aproxime para cortar bordas ou tarjas da imagem, e use as posições para
                        escolher que parte fica à mostra.
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}

            {c.tipo === 'cor' && (
              <div className="cor-input">
                <input
                  id={inputId}
                  type="color"
                  value={String(valores[c.id] || '#000000')}
                  onChange={(e) => onSet(c.id, e.target.value)}
                />
                {c.opcoes?.map((o) => (
                  <button
                    key={o.valor}
                    type="button"
                    className={`swatch ${valores[c.id] === o.valor ? 'on' : ''}`}
                    style={
                      o.valor.startsWith('url(')
                        ? { background: `${o.valor} center / cover no-repeat` }
                        : { background: o.valor }
                    }
                    title={o.rotulo ?? o.valor}
                    onClick={() => onSet(c.id, o.valor)}
                  />
                ))}
              </div>
            )}

            {c.tipo === 'forma' && (
              <div className="forma-input">
                {FORMAS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`forma-op ${valores[c.id] === f.id ? 'on' : ''}`}
                    title={f.label}
                    onClick={() => onSet(c.id, f.id)}
                  >
                    <svg viewBox="0 0 1 1" width="46" height="46" aria-hidden>
                      <path d={f.d} fill="currentColor" />
                    </svg>
                  </button>
                ))}
              </div>
            )}

            {c.tipo === 'textura' && (
              <>
                <div className="textura-grid">
                  {TEXTURAS_KA.map((t) => {
                    const ativo = String(valores[c.id] ?? 'nenhuma') === t.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={`textura-op ${ativo ? 'on' : ''}`}
                        title={t.rotulo}
                        aria-label={t.rotulo}
                        onClick={() => onSet(c.id, t.id)}
                      >
                        <span
                          className="textura-op__amostra"
                          style={t.id === 'nenhuma' ? undefined : estiloTextura(t.id, '#333333', 0.85, 0.28)}
                        >
                          {t.id === 'nenhuma' ? '∅' : ''}
                        </span>
                        <span className="textura-op__nome">{t.rotulo}</span>
                      </button>
                    )
                  })}
                </div>
                {String(valores[c.id] ?? 'nenhuma') !== 'nenhuma' && (
                  <div className="ajuste-foto tamanho-foto">
                    <label>Intensidade (mais clara ← → mais escura)</label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Number(valores[`${c.id}_int`] ?? 40)}
                      onChange={(e) => onSet(`${c.id}_int`, Number(e.target.value))}
                    />
                  </div>
                )}
              </>
            )}

            {c.tipo === 'range' && (
              <div className="ajuste-foto tamanho-foto">
                <input
                  type="range"
                  min={c.min}
                  max={c.max}
                  step={c.passo ?? 1}
                  value={Number(valores[c.id] ?? c.padrao ?? c.min)}
                  onChange={(e) => onSet(c.id, Number(e.target.value))}
                />
              </div>
            )}

            {c.ajuda && <p className="editor__hint">{c.ajuda}</p>}
          </div>
        )
      })}
    </>
  )
}
