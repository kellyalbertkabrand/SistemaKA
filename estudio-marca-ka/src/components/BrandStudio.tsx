import { useState } from 'react'
import { templatesDoCliente } from '../templates/registry'
import type { Template } from '../templates/types'
import { EditorPeca } from './EditorPeca'
import { Carrossel } from './Carrossel'
import { MiniPreview } from './MiniPreview'
import { Novidades } from './Novidades'
import { BaixarLogo } from './BaixarLogo'
import { logosDaMarca } from '../templates/logos'
import { useIconeDaMarca } from '../hooks/useIconeDaMarca'
import '../styles/painel.css'

type Selecao = Template | 'carrossel' | 'logo' | null

// Estúdio de uma marca: lista os templates daquela marca e abre o editor real.
// Reutilizado pelo painel da KA (por cliente) e pela área do cliente.
export function BrandStudio({ slug, admin = false }: { slug: string; admin?: boolean }) {
  const templates = templatesDoCliente(slug)
  const [sel, setSel] = useState<Selecao>(null)
  // O atalho salvo na tela do celular leva o monograma e o nome DESTA marca.
  useIconeDaMarca(slug)

  // Miniatura do cartão: a 1ª versão do logo, como o arquivo está no disco.
  const marcaLogos = logosDaMarca(slug)
  const primeira = marcaLogos?.versoes[0]
  const capaLogo = marcaLogos?.capa ?? primeira?.vetor ?? primeira?.original ?? primeira?.fonte ?? ''
  const rotuloLogo = marcaLogos?.rotulo ?? 'Baixar o logotipo'
  const temLogo = Boolean(capaLogo)

  if (templates.length === 0) {
    return (
      <div className="card">
        <h3>Nenhum modelo de card para esta marca ainda.</h3>
        <p>Os layouts desta marca serão adicionados em breve.</p>
      </div>
    )
  }

  if (sel === 'logo') {
    return (
      <>
        <div className="page__head">
          <div className="eyebrow">{templates[0].clienteNome}</div>
          <h1>{rotuloLogo}</h1>
          <p>Escolha a versão, a cor e o tamanho. O PNG sai com fundo transparente.</p>
          <p style={{ marginTop: '0.7rem' }}>
            <button className="btn--voltar" onClick={() => setSel(null)}>
              ← Voltar
            </button>
          </p>
        </div>
        <BaixarLogo slug={slug} />
      </>
    )
  }

  if (sel === 'carrossel') {
    return (
      <>
        <div className="page__head">
          <div className="eyebrow">{templates[0].clienteNome}</div>
          <h1>Montar carrossel</h1>
          <p>Até 10 slides. Em cada slide, escolha o modelo do card e preencha.</p>
          <p style={{ marginTop: '0.7rem' }}>
            <button className="btn--voltar" onClick={() => setSel(null)}>
              ← Voltar
            </button>
          </p>
        </div>
        <Carrossel templates={templates} ia={admin} />
      </>
    )
  }

  if (sel) {
    return (
      <>
        <div className="page__head">
          <div className="eyebrow">{sel.clienteNome}</div>
          <h1>{sel.nome}</h1>
          <p>{sel.descricao}</p>
          <p style={{ marginTop: '0.7rem' }}>
            <button className="btn--voltar" onClick={() => setSel(null)}>
              ← Trocar o modelo
            </button>
          </p>
        </div>
        <EditorPeca template={sel} ia={admin} />
      </>
    )
  }

  return (
    <>
      <div className="page__head">
        <div className="eyebrow">{templates[0].clienteNome}</div>
        <h1>O que você quer criar?</h1>
        <p>Escolha um modelo para uma peça única, ou monte um carrossel.</p>
        {admin && (
          <p style={{ marginTop: '0.7rem' }}>
            <a className="btn--pagina-cliente" href={`/${slug}`} target="_blank" rel="noopener noreferrer">
              🔗 Abrir página do cliente
            </a>
          </p>
        )}
      </div>

      <div className="grade-templates">
        <button className="tpl-card tpl-card--carrossel" onClick={() => setSel('carrossel')}>
          <div className="tpl-card__thumb">
            <div className="tpl-deck" aria-hidden="true">
              <span className="tpl-deck__slide" />
              <span className="tpl-deck__slide" />
              <span className="tpl-deck__slide">+</span>
              <span className="tpl-deck__tag">até 10 slides</span>
            </div>
          </div>
          <div className="tpl-card__corpo">
            <h3>Montar carrossel</h3>
            <p>Sequência de até 10 slides, cada um com o modelo de card que você escolher.</p>
            <div className="tpl-card__meta">
              <span>Feed 4:5</span>
              <span>Export .zip</span>
            </div>
          </div>
        </button>

        <button className="tpl-card tpl-card--logo" onClick={() => setSel('logo')}>
          <div className="tpl-card__thumb">
            {/* Selo de novidade: é para a pessoa reparar que o cartão apareceu.
                Quando deixar de ser novo (uns meses), apagar esta linha. */}
            <span className="tpl-selo">Novo</span>
            <div className="tpl-logo" aria-hidden="true">
              {temLogo ? (
                <img src={capaLogo} alt="" />
              ) : (
                <span className="tpl-logo__vazio">logo</span>
              )}
            </div>
          </div>
          <div className="tpl-card__corpo">
            <h3>{rotuloLogo}</h3>
            <p>
              O logotipo da marca em PNG com fundo transparente, PDF e, quando existe, o vetor em
              SVG — nas cores oficiais.
            </p>
            <div className="tpl-card__meta">
              <span>PNG transparente</span>
              <span>PDF</span>
            </div>
          </div>
        </button>

        {templates.map((t) => (
          <button key={t.id} className="tpl-card" onClick={() => setSel(t)}>
            <div className="tpl-card__thumb">
              <MiniPreview template={t} />
            </div>
            <div className="tpl-card__corpo">
              <h3>{t.nome}</h3>
              <p>{t.descricao}</p>
              <div className="tpl-card__meta">
                {t.formatos.map((f) => (
                  <span key={f.formato}>{f.rotulo}</span>
                ))}
              </div>
            </div>
          </button>
        ))}
      </div>

      {slug === 'shapes' && <Novidades />}
    </>
  )
}
