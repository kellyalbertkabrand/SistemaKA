import type { CSSProperties, ReactNode } from 'react'
import type { RenderProps, ValoresPeca } from '../types'
import { estiloImagem } from '../imagem'
import {
  arquivoLockup,
  arquivoMonograma,
  corApoio,
  corEscolhida,
  corRegua,
  corRodape,
  corTitulo,
  ehFundoEscuro,
  fundoDe,
  marcaClara,
} from './cores'
import './forma.css'

// ============================================================================
// Cards da FORMA · Ambientes Personalizados (dez/2026).
//
// Os 9 modelos saíram do carrossel oficial de portfólio somados ao que uma
// marcenaria de alto padrão publica toda semana. O que se repete em todos:
//
//   • PAPEL CREME ou foto com véu quente — a foto nunca aparece "crua"
//     quando tem texto por cima;
//   • TÍTULO em Playfair, de alto contraste, com muito ar em volta;
//   • uma RÉGUA fina de 4px como respiro — é o único ornamento da marca;
//   • CORPO em Montserrat leve;
//   • RODAPÉ com "FORMA AMBIENTES PERSONALIZADOS" bem espaçado e o
//     monograma no canto.
//
// Cada texto tem tamanho (`${id}_tam`) e cor (`${id}_cor`) próprios, como nas
// outras marcas do sistema.
// ============================================================================

function fator(valores: ValoresPeca, id: string): number {
  const v = Number(valores[`${id}_tam`])
  return Number.isFinite(v) && v > 0 ? v / 100 : 1
}

/** Estilo de um texto: cor fixada à mão (ou a derivada do fundo) + tamanho. */
function est(valores: ValoresPeca, id: string, corDerivada: string): CSSProperties {
  return {
    color: corEscolhida(valores[`${id}_cor`]) ?? corDerivada,
    ['--t' as string]: fator(valores, id),
  } as CSSProperties
}

/* *asteriscos* viram semibold NA MESMA COR do texto. A Forma não tem cor de
   acento: a ênfase é de peso, não de cor ("sofisticação sem ostentação"). */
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
      <strong key={k++} className="f-destaque">
        {m[1]}
      </strong>,
    )
    ultimo = RE_DESTAQUE.lastIndex
  }
  if (ultimo < texto.length) nos.push(<span key={k++}>{texto.slice(ultimo)}</span>)
  return nos
}

function classeCard(classe: string, formato: RenderProps['formato'], escuro: boolean) {
  const deitado = formato.largura > formato.altura
  return ['forma-card', classe, `fmt-${formato.formato}`, deitado ? 'forma-card--deitado' : '', escuro ? 'escuro' : '']
    .filter(Boolean)
    .join(' ')
}

/** O card é desenhado em px REAIS do formato — é o que o export rasteriza. */
function medida(formato: RenderProps['formato'], extra?: CSSProperties): CSSProperties {
  return { width: formato.largura, height: formato.altura, ...extra }
}

/** #RRGGBB + opacidade → rgba(). */
function comAlfa(hex: string, alfa: number): string {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.round(alfa * 100) / 100})`
}

/**
 * Fundo do card: a foto (quando houver) com um VÉU por cima, senão a cor ou o
 * degradê da marca. O véu é um degradê que fecha embaixo, onde ficam o texto
 * e o rodapé, e abre em cima, onde a foto respira.
 */
/** A mídia escolhida neste campo é um vídeo? (o tipo é gravado em `${id}_kind`;
 *  o valor pode ser um `blob:` do createObjectURL ou um `data:video...`). */
function ehVideo(valores: ValoresPeca, id: string): boolean {
  return (
    String(valores[`${id}_kind`] || '') === 'video' ||
    String(valores[id] || '').startsWith('data:video')
  )
}

function Fundo({
  valores,
  id = 'foto',
  desfocavel = false,
}: {
  valores: ValoresPeca
  id?: string
  desfocavel?: boolean
}) {
  const foto = String(valores[id] || '')
  const fundo = fundoDe(String(valores.cor_fundo || 'papel'))
  const veu = Math.min(100, Math.max(0, Number(valores.veu ?? 70))) / 100
  /* O desfoque sai numa CAIXA MAIOR que o card (inset negativo): o borrão
     come as beiradas da imagem, e sem essa folga apareceria uma moldura clara
     de meio centímetro em volta da foto. */
  const borrao = desfocavel ? Math.max(0, Number(valores.desfoque ?? 0)) : 0
  /* A mídia pode ser VÍDEO: os campos de foto da Forma declaram `aceitaVideo`,
     mas isto aqui só desenhava <img> — o vídeo entrava e o card ficava vazio,
     e o export morria em "Este card não tem vídeo" (não havia <video> nenhum
     para gravar). Mesmo padrão das outras marcas: autoPlay/muted/loop para o
     preview rodar, e o `exportarVideo` mede a janela pelo próprio elemento. */
  const img = ehVideo(valores, id) ? (
    <video
      className="f-fundo__foto"
      src={foto}
      style={estiloImagem(valores, id)}
      autoPlay
      muted
      loop
      playsInline
    />
  ) : (
    <img className="f-fundo__foto" src={foto} alt="" style={estiloImagem(valores, id)} />
  )
  if (!foto) return <div className="f-fundo" style={{ background: fundo.css }} />
  return (
    <div className="f-fundo" style={{ background: fundo.css }}>
      {borrao > 0 ? (
        <div
          className="f-fundo__borrao"
          style={{ filter: `blur(${borrao}px)`, inset: `-${Math.round(borrao * 2.5)}px` }}
        >
          {img}
        </div>
      ) : (
        img
      )}
      <div
        className="f-fundo__veu"
        style={{
          background:
            `linear-gradient(180deg, ${comAlfa(fundo.hex, veu * 0.42)} 0%, ` +
            `${comAlfa(fundo.hex, veu * 0.7)} 48%, ${comAlfa(fundo.hex, veu)} 100%)`,
        }}
      />
    </div>
  )
}

/** O "F" gigante e quase apagado atrás do conteúdo (capa e manifesto). */
function MarcaDagua({ valores, fundoEscuro }: { valores: ValoresPeca; fundoEscuro: boolean }) {
  const onde = String(valores.marca_dagua || 'nao')
  if (onde !== 'esquerda' && onde !== 'direita') return null
  const src = arquivoMonograma(String(valores.marca_cor || 'auto'), fundoEscuro)
  return <img className={`f-marca-dagua f-marca-dagua--${onde}`} src={src} alt="" />
}

/**
 * Rodapé da marca. Três decisões, porque sobre FOTO nenhuma delas tem resposta
 * única: onde fica, em que cor, e se o monograma é o VAZADO (o do carrossel,
 * elegante) ou o SÓLIDO (o que o designer desenhou justamente para não sumir
 * sobre imagem).
 */
function Rodape({ valores, fundoEscuro }: { valores: ValoresPeca; fundoEscuro: boolean }) {
  const onde = String(valores.marca || 'completo')
  if (onde === 'nao') return null
  const cor = String(valores.marca_cor || 'auto')
  const solido = String(valores.marca_traco || 'vazado') === 'solido'
  const src = arquivoMonograma(cor, fundoEscuro, solido)
  const soMono = onde !== 'completo'
  const lado = onde === 'monograma-esq' ? 'esquerda' : onde === 'monograma-centro' ? 'centro' : 'direita'
  return (
    <div
      className={['f-rodape', soMono ? 'f-rodape--monograma' : '', soMono ? `f-rodape--${lado}` : '']
        .filter(Boolean)
        .join(' ')}
      style={{ color: corRodape(cor, fundoEscuro) }}
    >
      <span className="f-rodape__texto">Forma Ambientes Personalizados</span>
      <img className="f-rodape__mono" src={src} alt="Forma · Ambientes Personalizados" />
    </div>
  )
}

/** Régua fina — o respiro da marca. */
function Regua({ fundo, sangra = false }: { fundo: string; sangra?: boolean }) {
  return (
    <div
      className={sangra ? 'f-regua f-regua--sangra' : 'f-regua'}
      style={{ background: corRegua(fundo) }}
    />
  )
}

/** Uma célula do mosaico: a foto, ou o lugar dela marcado a tracejado. */
function Celula({ valores, id, classe }: { valores: ValoresPeca; id: string; classe: string }) {
  const foto = String(valores[id] || '')
  return (
    <div className={`f-mos__cel ${classe}`}>
      {foto ? (
        ehVideo(valores, id) ? (
          <video src={foto} style={estiloImagem(valores, id)} autoPlay muted loop playsInline />
        ) : (
          <img src={foto} alt="" style={estiloImagem(valores, id)} />
        )
      ) : (
        <div className="f-mos__vazia">Foto</div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// 1. CAPA — abertura do carrossel.
// ---------------------------------------------------------------------------
export function FormaCapaCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'cafe')
  const escuro = ehFundoEscuro(fundo)
  const chapeu = String(valores.chapeu || '')
  const sub = String(valores.subtitulo || '')
  return (
    <div className={classeCard('forma-capa', formato, escuro)} style={medida(formato)}>
      <Fundo valores={valores} />
      <MarcaDagua valores={valores} fundoEscuro={escuro} />
      <div className="f-conteudo f-conteudo--centro">
        {chapeu && (
          <p className="f-assinatura" style={est(valores, 'chapeu', corApoio(fundo))}>
            {chapeu}
          </p>
        )}
        <h1 className="f-titulo f-titulo--capa" style={est(valores, 'titulo', corTitulo(fundo))}>
          {comDestaque(String(valores.titulo || ''))}
        </h1>
        <Regua fundo={fundo} />
        {sub && (
          <p className="f-texto" style={est(valores, 'subtitulo', corApoio(fundo))}>
            {comDestaque(sub)}
          </p>
        )}
      </div>
      <Rodape valores={valores} fundoEscuro={escuro} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 2. MANIFESTO — chapéu + título grande + régua que sangra + corpo.
// ---------------------------------------------------------------------------
export function FormaManifestoCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'papel')
  const escuro = ehFundoEscuro(fundo)
  const chapeu = String(valores.chapeu || '')
  return (
    <div className={classeCard('forma-manifesto', formato, escuro)} style={medida(formato)}>
      <Fundo valores={valores} />
      <MarcaDagua valores={valores} fundoEscuro={escuro} />
      <div className="f-conteudo f-conteudo--base">
        {chapeu && (
          <p className="f-chapeu" style={est(valores, 'chapeu', corApoio(fundo))}>
            {chapeu}
          </p>
        )}
        <h1 className="f-titulo" style={est(valores, 'titulo', corTitulo(fundo))}>
          {comDestaque(String(valores.titulo || ''))}
        </h1>
        <div style={{ position: 'relative', height: 4 }}>
          <Regua fundo={fundo} sangra />
        </div>
        <p className="f-texto" style={est(valores, 'texto', corApoio(fundo))}>
          {comDestaque(String(valores.texto || ''))}
        </p>
      </div>
      <Rodape valores={valores} fundoEscuro={escuro} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 3. AMBIENTE — uma foto só, grande, com o título numa faixa de papel.
// ---------------------------------------------------------------------------
export function FormaAmbienteCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'papel')
  const escuro = ehFundoEscuro(fundo)
  const texto = String(valores.texto || '')
  if (String(valores.foto_modo || 'faixa') === 'inteira') {
    return <FotoInteira valores={valores} formato={formato} classe="forma-ambiente" />
  }
  return (
    <div
      className={classeCard('forma-ambiente', formato, escuro)}
      style={medida(formato, { background: fundoDe(fundo).css })}
    >
      <div className="f-mosaico f-mosaico--solo">
        <Celula valores={valores} id="foto" classe="f-mos__foto1" />
        <div className="f-mos__titulo">
          <h1 className="f-titulo f-titulo--medio" style={est(valores, 'titulo', corTitulo(fundo))}>
            {comDestaque(String(valores.titulo || ''))}
          </h1>
          {texto && (
            <p className="f-texto" style={est(valores, 'texto', corApoio(fundo))}>
              {comDestaque(texto)}
            </p>
          )}
        </div>
      </div>
      <Rodape valores={valores} fundoEscuro={escuro} />
    </div>
  )
}

/** Os dois mosaicos só diferem na grade — o miolo é o mesmo. */
// "Uma foto só (card inteiro)": a foto ocupa o card TODO e o texto fica por
// cima, ancorado embaixo (onde o véu é mais forte e a leitura se segura).
// Sem título nem texto, sai só a foto — é o card de abertura de carrossel.
function FotoInteira({ valores, formato, classe }: RenderProps & { classe: string }) {
  const fundo = String(valores.cor_fundo || 'papel')
  const escuro = ehFundoEscuro(fundo)
  const titulo = String(valores.titulo || '')
  const texto = String(valores.texto || '')
  return (
    <div className={classeCard(classe, formato, escuro)} style={medida(formato)}>
      <Fundo valores={valores} />
      {(titulo || texto) && (
        <div className="f-conteudo f-conteudo--base">
          {titulo && (
            <h1 className="f-titulo f-titulo--medio" style={est(valores, 'titulo', corTitulo(fundo))}>
              {comDestaque(titulo)}
            </h1>
          )}
          {texto && (
            <p className="f-texto" style={est(valores, 'texto', corApoio(fundo))}>
              {comDestaque(texto)}
            </p>
          )}
        </div>
      )}
      <Rodape valores={valores} fundoEscuro={escuro} />
    </div>
  )
}

function Mosaico({ valores, formato, variante }: RenderProps & { variante: 'a' | 'b' }) {
  const fundo = String(valores.cor_fundo || 'papel')
  const escuro = ehFundoEscuro(fundo)
  const texto = String(valores.texto || '')
  if (String(valores.foto_modo || 'mosaico') === 'inteira') {
    return <FotoInteira valores={valores} formato={formato} classe={`forma-mosaico-${variante}`} />
  }
  return (
    <div
      className={classeCard(`forma-mosaico-${variante}`, formato, escuro)}
      style={medida(formato, { background: fundoDe(fundo).css })}
    >
      <div className={`f-mosaico f-mosaico--${variante}`}>
        <Celula valores={valores} id="foto" classe="f-mos__foto1" />
        <Celula valores={valores} id="foto2" classe="f-mos__foto2" />
        <Celula valores={valores} id="foto3" classe="f-mos__foto3" />
        <div className="f-mos__titulo">
          <h1 className="f-titulo f-titulo--medio" style={est(valores, 'titulo', corTitulo(fundo))}>
            {comDestaque(String(valores.titulo || ''))}
          </h1>
          {texto && (
            <p className="f-texto" style={est(valores, 'texto', corApoio(fundo))}>
              {comDestaque(texto)}
            </p>
          )}
        </div>
      </div>
      <Rodape valores={valores} fundoEscuro={escuro} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 4 e 5. MOSAICOS de portfólio.
// ---------------------------------------------------------------------------
export function FormaMosaicoACard(p: RenderProps) {
  return <Mosaico {...p} variante="a" />
}
export function FormaMosaicoBCard(p: RenderProps) {
  return <Mosaico {...p} variante="b" />
}

// ---------------------------------------------------------------------------
// 6. FOTO EMOLDURADA — fundo da marca, título em cima, foto dentro de um
//    fio fino, texto embaixo. É o card "PERSONALIZAÇÃO" do carrossel.
// ---------------------------------------------------------------------------
export function FormaMolduraCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'madeira')
  const escuro = ehFundoEscuro(fundo)
  const foto = String(valores.foto || '')
  return (
    <div
      className={classeCard('forma-moldura', formato, escuro)}
      style={medida(formato, { background: fundoDe(fundo).css })}
    >
      <div className="f-conteudo f-conteudo--centro">
        <h1 className="f-titulo f-titulo--medio" style={est(valores, 'titulo', corTitulo(fundo))}>
          {comDestaque(String(valores.titulo || ''))}
        </h1>
        <div className="f-moldura" style={{ color: corRegua(fundo) }}>
          <div className="f-moldura__janela">
            {foto ? (
              ehVideo(valores, 'foto') ? (
                <video src={foto} style={estiloImagem(valores, 'foto')} autoPlay muted loop playsInline />
              ) : (
                <img src={foto} alt="" style={estiloImagem(valores, 'foto')} />
              )
            ) : (
              <div className="f-mos__vazia" style={{ color: corApoio(fundo) }}>
                Foto
              </div>
            )}
          </div>
        </div>
        <p className="f-texto" style={est(valores, 'texto', corApoio(fundo))}>
          {comDestaque(String(valores.texto || ''))}
        </p>
      </div>
      <Rodape valores={valores} fundoEscuro={escuro} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 7. CITAÇÃO — a frase da marca sobre foto, em serifada itálica.
// ---------------------------------------------------------------------------
export function FormaCitacaoCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'cafe')
  const escuro = ehFundoEscuro(fundo)
  const autor = String(valores.autor || '')
  return (
    <div className={classeCard('forma-citacao', formato, escuro)} style={medida(formato)}>
      <Fundo valores={valores} />
      <div className="f-conteudo f-conteudo--centro">
        <Regua fundo={fundo} />
        <p className="f-citacao" style={est(valores, 'citacao', corTitulo(fundo))}>
          {comDestaque(String(valores.citacao || ''))}
        </p>
        {autor && (
          <p className="f-assinatura" style={est(valores, 'autor', corApoio(fundo))}>
            {autor}
          </p>
        )}
        <Regua fundo={fundo} />
      </div>
      <Rodape valores={valores} fundoEscuro={escuro} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 8b. DEPOIMENTO — desenhado em cima do card real que a KA mandou: a foto bem
// desfocada ao fundo, uma MOLDURA de cantos arredondados ABERTA em duas
// pontas (alto-esquerda e baixo-direita), as aspas ocupando essas aberturas,
// a fala à esquerda e, embaixo à direita, as estrelas e o nome de quem falou.
// As medidas saíram pixel a pixel do modelo — estão anotadas no forma.css.
// ---------------------------------------------------------------------------

/* As aspas também em VETOR. Medi as do modelo: cada marca é quase quadrada
   (44x46), e NENHUMA das fontes da marca chega perto disso — a Playfair mais
   pesada dá 1,43 de proporção e o modelo pede 2,0 no par. Desenhadas, ficam
   iguais ao modelo e não dependem de fonte nenhuma. A de abrir é a de fechar
   girada meia-volta, como na tipografia. */
function Aspas({ abrindo = false }: { abrindo?: boolean }) {
  const marca = (
    <>
      <circle cx="62" cy="31" r="31" />
      <path d="M33 40 L92 40 C86 68 56 90 8 100 C26 84 33 62 33 40 Z" />
    </>
  )
  return (
    <svg className="f-depo__aspas" viewBox="0 0 210 100" aria-hidden>
      <g fill="currentColor" transform={abrindo ? 'rotate(180 105 50)' : undefined}>
        {marca}
        <g transform="translate(110 0)">{marca}</g>
      </g>
    </svg>
  )
}

/* Estrela em VETOR, não o caractere "★": as fontes da marca não têm esse
   glifo, então ele cairia na fonte do sistema e sairia com desenho diferente
   em cada computador (e o export embute só as fontes da marca). */
function Estrela() {
  return (
    <svg className="f-depo__estrela" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M12 1.6l3.09 6.26 6.91 1-5 4.87 1.18 6.88L12 17.36l-6.18 3.25L7 13.73l-5-4.87 6.91-1L12 1.6z"
      />
    </svg>
  )
}

export function FormaDepoimentoCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'cafe')
  const escuro = ehFundoEscuro(fundo)
  const nome = String(valores.nome || '')
  const estrelas = Math.max(0, Math.min(5, Math.round(Number(valores.estrelas ?? 5))))
  const tinta = corTitulo(fundo)
  return (
    <div className={classeCard('forma-depoimento', formato, escuro)} style={medida(formato)}>
      <Fundo valores={valores} desfocavel />
      <div className="f-depo" style={{ color: tinta }}>
        <span className="f-depo__canto f-depo__canto--a" />
        <span className="f-depo__canto f-depo__canto--b" />
        <span className="f-depo__aspa f-depo__aspa--ini">
          <Aspas abrindo />
        </span>
        <span className="f-depo__aspa f-depo__aspa--fim">
          <Aspas />
        </span>
        <div className="f-depo__corpo">
          <p className="f-depo__texto" style={est(valores, 'depoimento', tinta)}>
            {comDestaque(String(valores.depoimento || ''))}
          </p>
        </div>
        <div className="f-depo__quem">
          {estrelas > 0 && (
            <div className="f-depo__estrelas" aria-label={`${estrelas} de 5 estrelas`}>
              {Array.from({ length: estrelas }, (_, i) => (
                <Estrela key={i} />
              ))}
            </div>
          )}
          {nome && (
            <p className="f-depo__nome" style={est(valores, 'nome', tinta)}>
              {nome}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 8. TÓPICOS — lista numerada (etapas do processo, o que está incluso…).
// ---------------------------------------------------------------------------
export function FormaTopicosCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'papel')
  const escuro = ehFundoEscuro(fundo)
  const itens = String(valores.topicos || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  return (
    <div className={classeCard('forma-topicos', formato, escuro)} style={medida(formato)}>
      <Fundo valores={valores} />
      <div className="f-conteudo f-conteudo--cheio">
        <h1 className="f-titulo f-titulo--medio" style={est(valores, 'titulo', corTitulo(fundo))}>
          {comDestaque(String(valores.titulo || ''))}
        </h1>
        <Regua fundo={fundo} />
        <ul className="f-topicos">
          {itens.map((item, i) => (
            <li className="f-topico" key={i} style={est(valores, 'topicos', corApoio(fundo))}>
              <span className="f-topico__n" style={{ color: corTitulo(fundo) }}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span>{comDestaque(item)}</span>
            </li>
          ))}
        </ul>
      </div>
      <Rodape valores={valores} fundoEscuro={escuro} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// 9. CHAMADA — o último card: frase, o lockup grande e o convite.
// ---------------------------------------------------------------------------
export function FormaChamadaCard({ valores, formato }: RenderProps) {
  const fundo = String(valores.cor_fundo || 'cafe')
  const escuro = ehFundoEscuro(fundo)
  const cor = String(valores.marca_cor || 'auto')
  const botao = String(valores.botao || '')
  const fita = String(valores.fita || '')
  const deitado = formato.largura > formato.altura
  /* O lockup grande: 'auto' segue o formato (o que já valia), mas a KA pode
     fixar o F EM CIMA do nome (empilhado) ou NA FRENTE dele (horizontal) —
     os dois desenhos são oficiais. */
  const lockup = String(valores.lockup || 'auto')
  const lockupDeitado = lockup === 'auto' ? deitado : lockup === 'horizontal'
  return (
    <div className={classeCard('forma-chamada', formato, escuro)} style={medida(formato)}>
      <Fundo valores={valores} />
      <div className="f-conteudo f-conteudo--centro f-conteudo--centro-total">
        <p className="f-texto f-texto--grande" style={est(valores, 'frase', corTitulo(fundo))}>
          {comDestaque(String(valores.frase || ''))}
        </p>
        {fita && (
          <span
            className="f-cta__fita"
            style={{ color: marcaClara(cor, escuro) ? '#F5F1E5' : '#1A1816' }}
          >
            {fita}
          </span>
        )}
        <img className="f-cta__lockup" src={arquivoLockup(cor, escuro, lockupDeitado)} alt="Forma" />
        {botao && (
          <span className="f-cta__botao" style={{ color: corTitulo(fundo) }}>
            {botao}
          </span>
        )}
      </div>
    </div>
  )
}
