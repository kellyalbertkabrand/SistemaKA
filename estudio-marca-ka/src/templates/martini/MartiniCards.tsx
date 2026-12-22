import type { CSSProperties, ReactNode } from 'react'
import type { RenderProps, ValoresPeca } from '../types'
import { estiloImagem } from '../imagem'
import {
  COR_CREME,
  COR_DOURADO,
  COR_MARROM,
  COR_VERDE_FAIXA,
  arquivoLogo,
  corApoio,
  corEscolhida,
  corTitulo,
  ehFundoEscuro,
  fundoDe,
} from './cores'
import './martini.css'

// ============================================================================
// Cards do LUCAS MARTINI — Proteção & Sucessão (dez/2026).
//
// Os 9 modelos saíram do carrossel oficial dele (MARTINI_01) somados ao que
// um planejador patrimonial publica toda semana. O que se repete em todos:
//
//   • FOTO com véu escuro por cima (a foto nunca aparece "crua": o texto tem
//     de ficar legível em qualquer imagem que o Lucas mandar);
//   • TÍTULO em serifada MAIÚSCULA com entreletra larga;
//   • CORPO leve, e o DOURADO só como acento — aspas, régua, número, logo;
//   • LOGO dourado centralizado no rodapé.
//
// Cada texto tem tamanho (`${id}_tam`) e cor (`${id}_cor`) próprios, como nas
// outras marcas do sistema.
// ============================================================================

function fator(valores: ValoresPeca, id: string): number {
  const v = Number(valores[`${id}_tam`])
  return Number.isFinite(v) && v > 0 ? v / 100 : 1
}

/** Estilo de um texto: cor escolhida (ou a derivada do fundo) + tamanho. */
function est(valores: ValoresPeca, id: string, corDerivada: string): CSSProperties {
  return {
    color: corEscolhida(valores[`${id}_cor`]) ?? corDerivada,
    ['--t' as string]: fator(valores, id),
  } as CSSProperties
}

/** *asteriscos* viram dourado — é como o Lucas destaca uma palavra. */
const RE_DESTAQUE = /\*([^*]+)\*/g
function comDestaque(texto: string): ReactNode[] {
  const nos: ReactNode[] = []
  let ultimo = 0
  let k = 0
  let m: RegExpExecArray | null
  RE_DESTAQUE.lastIndex = 0
  while ((m = RE_DESTAQUE.exec(texto))) {
    if (m.index > ultimo) nos.push(<span key={k++}>{texto.slice(ultimo, m.index)}</span>)
    nos.push(
      <strong key={k++} className="m-destaque">
        {m[1]}
      </strong>,
    )
    ultimo = RE_DESTAQUE.lastIndex
  }
  if (ultimo < texto.length) nos.push(<span key={k++}>{texto.slice(ultimo)}</span>)
  return nos
}

function classeCard(classe: string, formato: RenderProps['formato'], claro: boolean) {
  const deitado = formato.largura > formato.altura
  return [
    'martini-card',
    classe,
    `fmt-${formato.formato}`,
    deitado ? 'martini-card--deitado' : '',
    claro ? 'claro' : '',
  ]
    .filter(Boolean)
    .join(' ')
}

/**
 * Fundo do card: a foto (quando houver) com um VÉU por cima, senão a cor
 * chapada. O véu é um degradê da cor do fundo — mais fechado embaixo, onde
 * ficam o texto e o logo, e mais aberto em cima, onde a foto respira.
 */
/** A mídia escolhida neste campo é um vídeo? (o tipo fica em `${id}_kind`.) */
function ehVideo(valores: ValoresPeca, id: string): boolean {
  return (
    String(valores[`${id}_kind`] || '') === 'video' ||
    String(valores[id] || '').startsWith('data:video')
  )
}

function Fundo({ valores, id = 'foto' }: { valores: ValoresPeca; id?: string }) {
  const foto = String(valores[id] || '')
  const fundo = fundoDe(String(valores.cor_fundo || 'verde'))
  const veu = Math.min(100, Math.max(0, Number(valores.veu ?? 70))) / 100
  if (!foto) return <div className="m-fundo" style={{ background: fundo.hex }} />
  return (
    <div className="m-fundo">
      {/* Pode ser VÍDEO: os campos de foto declaram `aceitaVideo`, mas isto só
          desenhava <img> — o vídeo entrava, o card ficava vazio e o export
          morria em "Este card não tem vídeo". */}
      {ehVideo(valores, id) ? (
        <video
          className="m-fundo__foto"
          src={foto}
          style={estiloImagem(valores, id)}
          autoPlay
          muted
          loop
          playsInline
        />
      ) : (
        <img className="m-fundo__foto" src={foto} alt="" style={estiloImagem(valores, id)} />
      )}
      <div
        className="m-fundo__veu"
        style={{
          background:
            `linear-gradient(180deg, ${comAlfa(fundo.hex, veu * 0.45)} 0%, ` +
            `${comAlfa(fundo.hex, veu * 0.72)} 45%, ${comAlfa(fundo.hex, veu)} 100%)`,
        }}
      />
    </div>
  )
}

/** #RRGGBB + opacidade → rgba(). */
function comAlfa(hex: string, alfa: number): string {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.round(alfa * 100) / 100})`
}

/** Assinatura do rodapé: o lockup dourado, centralizado. */
/* Onde o logo fica no rodapé. 'sim' é o valor ANTIGO (antes de existir a
   escolha de lado) e vale como esquerda, p/ não mudar card já montado. */
function ladoDoLogo(valor: string): 'esquerda' | 'centro' | 'direita' {
  if (valor === 'centro' || valor === 'direita') return valor
  return 'esquerda'
}

function Rodape({ valores }: { valores: ValoresPeca }) {
  const onde = String(valores.logo || 'esquerda')
  if (onde === 'nao') return null
  const cor = String(valores.logo_cor || 'dourado')
  return (
    <div className={`m-rodape m-rodape--${ladoDoLogo(onde)}`}>
      <img
        className={`m-rodape__logo${cor === 'dourado' ? '' : ' m-rodape__logo--mono'}`}
        src={arquivoLogo(cor)}
        alt="Martini · Proteção & Sucessão"
      />
    </div>
  )
}

/** Bloco de citação: aspas douradas + régua + texto. É a marca do carrossel. */
function Citacao({
  valores,
  id,
  fundo,
  children,
}: {
  valores: ValoresPeca
  id: string
  fundo: string
  children?: ReactNode
}) {
  const texto = String(valores[id] || '')
  if (!texto && !children) return null
  return (
    <div className="m-citacao">
      <span className="m-aspas">“</span>
      <div className="m-citacao__corpo">
        <div className="m-corpo" style={est(valores, id, corApoio(fundo))}>
          {comDestaque(texto)}
        </div>
        {children}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 1 · CAPA — foto cheia, título grande embaixo, logo. (card 01 do carrossel)
// ---------------------------------------------------------------------------
export function MartiniCapaCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'verde')
  const claro = !ehFundoEscuro(fundo)
  const titulo = String(valores.titulo || '')
  const chapeu = String(valores.chapeu || '')
  return (
    <div
      className={classeCard('martini-capa', formato, claro)}
      style={{ width: formato.largura, height: formato.altura }}
    >
      <Fundo valores={valores} />
      <div className="m-conteudo m-conteudo--base">
        {chapeu && (
          <div className="m-chapeu" style={est(valores, 'chapeu', COR_DOURADO)}>
            {chapeu}
          </div>
        )}
        {titulo && (
          <div className="m-titulo m-titulo--capa" style={est(valores, 'titulo', corTitulo(fundo))}>
            <span className="m-titulo__regua" />
            <span>{comDestaque(titulo)}</span>
          </div>
        )}
      </div>
      <Rodape valores={valores} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 2 · CITAÇÃO SOBRE FOTO — título + bloco de citação. (cards 02, 04, 05, 06)
// ---------------------------------------------------------------------------
export function MartiniCitacaoCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'marrom')
  const claro = !ehFundoEscuro(fundo)
  const titulo = String(valores.titulo || '')
  return (
    <div
      className={classeCard('martini-citacao-card', formato, claro)}
      style={{ width: formato.largura, height: formato.altura }}
    >
      <Fundo valores={valores} />
      <div className="m-conteudo m-conteudo--base">
        {titulo && (
          <div className="m-titulo" style={est(valores, 'titulo', corTitulo(fundo))}>
            {comDestaque(titulo)}
          </div>
        )}
        <Citacao valores={valores} id="texto" fundo={fundo} />
      </div>
      <Rodape valores={valores} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 3 · FOTO EM CIMA, TEXTO EMBAIXO — a foto respira inteira. (card 03)
// ---------------------------------------------------------------------------
export function MartiniFotoTextoCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'marrom')
  const claro = !ehFundoEscuro(fundo)
  const foto = String(valores.foto || '')
  const altura = Math.min(72, Math.max(35, Number(valores.altura_foto ?? 55)))
  return (
    <div
      className={classeCard('martini-fototexto', formato, claro)}
      style={{ width: formato.largura, height: formato.altura, background: fundoDe(fundo).hex }}
    >
      <div className="m-meia-foto" style={{ height: `${altura}%` }}>
        {foto &&
          (ehVideo(valores, 'foto') ? (
            <video src={foto} style={estiloImagem(valores, 'foto')} autoPlay muted loop playsInline />
          ) : (
            <img src={foto} alt="" style={estiloImagem(valores, 'foto')} />
          ))}
      </div>
      <div className="m-conteudo m-conteudo--meio" style={{ top: `${altura}%` }}>
        <Citacao valores={valores} id="texto" fundo={fundo} />
      </div>
      <Rodape valores={valores} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 4 · FAIXA DE DESTAQUE — foto, faixa verde com uma linha, frase grande. (08)
// ---------------------------------------------------------------------------
export function MartiniFaixaCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'marrom')
  const claro = !ehFundoEscuro(fundo)
  const faixa = String(valores.faixa || '')
  const frase = String(valores.frase || '')
  const foto = String(valores.foto || '')
  const altura = Math.min(62, Math.max(28, Number(valores.altura_foto ?? 45)))
  return (
    <div
      className={classeCard('martini-faixa', formato, claro)}
      style={{ width: formato.largura, height: formato.altura, background: fundoDe(fundo).hex }}
    >
      <div className="m-meia-foto" style={{ height: `${altura}%` }}>
        {foto &&
          (ehVideo(valores, 'foto') ? (
            <video src={foto} style={estiloImagem(valores, 'foto')} autoPlay muted loop playsInline />
          ) : (
            <img src={foto} alt="" style={estiloImagem(valores, 'foto')} />
          ))}
      </div>
      <div className="m-conteudo m-conteudo--meio" style={{ top: `${altura}%` }}>
        {faixa && (
          <div className="m-faixa" style={{ background: COR_VERDE_FAIXA }}>
            <span style={est(valores, 'faixa', '#F4EEE7')}>{comDestaque(faixa)}</span>
          </div>
        )}
        {frase && (
          <div className="m-citacao m-citacao--frase">
            <span className="m-aspas">“</span>
            <div className="m-citacao__corpo">
              <div className="m-titulo" style={est(valores, 'frase', corTitulo(fundo))}>
                {comDestaque(frase)}
              </div>
            </div>
          </div>
        )}
      </div>
      <Rodape valores={valores} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 5 · CHAMADA (CTA) — logo grande, frase e a pílula creme. (card 09)
// ---------------------------------------------------------------------------
export function MartiniCtaCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'marrom')
  const claro = !ehFundoEscuro(fundo)
  const frase = String(valores.frase || '')
  const botao = String(valores.botao || '')
  return (
    <div
      className={classeCard('martini-cta', formato, claro)}
      style={{ width: formato.largura, height: formato.altura }}
    >
      <Fundo valores={valores} />
      {/* A moldura de cantos arredondados é a assinatura deste card. */}
      <div className="m-moldura" />
      <div className="m-conteudo m-conteudo--centro">
        <img
          className={`m-cta__logo${String(valores.logo_cor || 'dourado') === 'dourado' ? '' : ' m-cta__logo--mono'}`}
          src={arquivoLogo(String(valores.logo_cor || 'dourado'), true)}
          alt="Lucas Martini"
        />
        {frase && (
          <div className="m-corpo m-corpo--centro" style={est(valores, 'frase', corApoio(fundo))}>
            {comDestaque(frase)}
          </div>
        )}
        {botao && (
          <div className="m-pilula" style={{ background: COR_CREME }}>
            <span style={est(valores, 'botao', COR_MARROM)}>{botao}</span>
          </div>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 6 · FRASE — sem foto. A frase sozinha, no fundo da marca.
// ---------------------------------------------------------------------------
export function MartiniFraseCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'verde')
  const claro = !ehFundoEscuro(fundo)
  const frase = String(valores.frase || '')
  const assina = String(valores.assinatura || '')
  return (
    <div
      className={classeCard('martini-frase', formato, claro)}
      style={{ width: formato.largura, height: formato.altura, background: fundoDe(fundo).hex }}
    >
      <div className="m-conteudo m-conteudo--centro">
        <span className="m-aspas m-aspas--solta">“</span>
        {frase && (
          <div className="m-titulo m-titulo--frase" style={est(valores, 'frase', corTitulo(fundo))}>
            {comDestaque(frase)}
          </div>
        )}
        {assina && (
          <div className="m-assinatura" style={est(valores, 'assinatura', COR_DOURADO)}>
            {assina}
          </div>
        )}
      </div>
      <Rodape valores={valores} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 7 · NÚMERO — um dado grande em dourado. ("Mais de mil clientes…")
// ---------------------------------------------------------------------------
export function MartiniNumeroCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'verde')
  const claro = !ehFundoEscuro(fundo)
  const numero = String(valores.numero || '')
  const rotulo = String(valores.rotulo || '')
  const apoio = String(valores.apoio || '')
  return (
    <div
      className={classeCard('martini-numero', formato, claro)}
      style={{ width: formato.largura, height: formato.altura }}
    >
      <Fundo valores={valores} />
      <div className="m-conteudo m-conteudo--centro">
        {numero && (
          <div className="m-numero" style={est(valores, 'numero', COR_DOURADO)}>
            {numero}
          </div>
        )}
        {rotulo && (
          <div className="m-titulo m-titulo--rotulo" style={est(valores, 'rotulo', corTitulo(fundo))}>
            {comDestaque(rotulo)}
          </div>
        )}
        {apoio && (
          <>
            <span className="m-risco" />
            <div className="m-corpo m-corpo--centro" style={est(valores, 'apoio', corApoio(fundo))}>
              {comDestaque(apoio)}
            </div>
          </>
        )}
      </div>
      <Rodape valores={valores} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 8 · TÓPICOS — uma lista curta, cada item com marcador dourado.
// ---------------------------------------------------------------------------
export function MartiniTopicosCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'verde')
  const claro = !ehFundoEscuro(fundo)
  const titulo = String(valores.titulo || '')
  // Uma linha por item — é como a KA já escreve nos outros templates.
  const itens = String(valores.itens || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  return (
    <div
      className={classeCard('martini-topicos', formato, claro)}
      style={{ width: formato.largura, height: formato.altura }}
    >
      <Fundo valores={valores} />
      <div className="m-conteudo m-conteudo--cheio">
        {titulo && (
          <div className="m-titulo" style={est(valores, 'titulo', corTitulo(fundo))}>
            {comDestaque(titulo)}
          </div>
        )}
        {itens.length > 0 && (
          <ul className="m-lista" style={est(valores, 'itens', corApoio(fundo))}>
            {itens.map((item, i) => (
              <li key={i}>
                <span className="m-marcador" />
                <span>{comDestaque(item)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Rodape valores={valores} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 9 · APRESENTAÇÃO — foto, nome, cargo e as credenciais. (autoridade)
// ---------------------------------------------------------------------------
export function MartiniPerfilCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'verde')
  const claro = !ehFundoEscuro(fundo)
  const nome = String(valores.nome || '')
  const cargo = String(valores.cargo || '')
  const credenciais = String(valores.credenciais || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  return (
    <div
      className={classeCard('martini-perfil', formato, claro)}
      style={{ width: formato.largura, height: formato.altura }}
    >
      <Fundo valores={valores} />
      <div className="m-conteudo m-conteudo--cheio">
        {cargo && (
          <div className="m-chapeu" style={est(valores, 'cargo', COR_DOURADO)}>
            {cargo}
          </div>
        )}
        {nome && (
          <div className="m-titulo m-titulo--capa" style={est(valores, 'nome', corTitulo(fundo))}>
            <span className="m-titulo__regua" />
            <span>{comDestaque(nome)}</span>
          </div>
        )}
        {credenciais.length > 0 && (
          <div className="m-credenciais" style={est(valores, 'credenciais', corApoio(fundo))}>
            {credenciais.map((c, i) => (
              <span key={i} className="m-credencial">
                {c}
              </span>
            ))}
          </div>
        )}
      </div>
      <Rodape valores={valores} />
    </div>
  )
}
