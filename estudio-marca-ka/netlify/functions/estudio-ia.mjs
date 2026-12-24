// ============================================================================
// FUNÇÃO DE SERVIDOR (Netlify) — Assistente de IA do ESTÚDIO.
//
// Recebe { marca, marcaNome, pedido, catalogo, quantos?, modoFixo? } e devolve
// { cards: [{ modelo, valores }], resumo }.
//
// ⚠️ A IA NÃO DESENHA NADA. Ela escolhe um dos MODELOS que o front mandou no
// `catalogo` e preenche os CAMPOS daquele modelo. Fonte, paleta, moldura,
// cabeçalho e rodapé não estão no alcance dela — é o front que desenha, com o
// mesmo componente de sempre. Por isso a identidade da marca não tem como
// quebrar, e por isso o front ainda peneira tudo (src/lib/iaEstudio.ts).
//
// A CHAVE da Anthropic fica SÓ aqui, na variável de ambiente do Netlify —
// NUNCA vai para o navegador.
//
// Configurar no Netlify (Site settings → Environment variables):
//   ANTHROPIC_API_KEY = sk-ant-...        (ou ANTHROPIC_API_KEY_CONTRATO, que
//                                          é como a KA já cadastrou a dela)
//   ANTHROPIC_MODEL   = claude-sonnet-5-6 (opcional)
// ============================================================================

const MODELO = (process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-6').trim()
// Se o modelo configurado não existir na conta, tenta este antes de desistir.
const MODELO_RESERVA = 'claude-sonnet-5'

// ---------------------------------------------------------------------------
// TETO DIÁRIO.
//
// A barra de IA só aparece no painel da KA, mas o ENDEREÇO desta função está
// no JavaScript do site, que é público — quem abrir o código do navegador
// acha. Sem um teto, isso é um botão que gasta a conta da Anthropic da KA.
// Guardamos um contador por dia em `ia_uso/<AAAA-MM-DD>` e recusamos acima do
// limite. Se o Firestore não responder, a contagem é PULADA (o recurso não
// pode parar por causa de uma falha do contador) — então é um teto, não um
// cofre. O cofre de verdade é o modo seguro (login + regras), ainda em espera.
// ---------------------------------------------------------------------------
const TETO_DIA = Number(process.env.IA_ESTUDIO_TETO_DIA || 60)
const PROJETO = process.env.FIRESTORE_PROJECT || 'estudio-de-marcas-ka'
// A apiKey do Firebase é PÚBLICA por design (já está no JavaScript do site;
// quem protege os dados são as Regras do Firestore). Fica aqui como reserva
// para o contador funcionar mesmo sem FIRESTORE_API_KEY no Netlify.
const CHAVE_FS = (process.env.FIRESTORE_API_KEY || 'AIzaSyB0wvONtPSbE8dleIYlzmWxeylVxfkZGm0').trim()
const DOC_USO = (dia) =>
  `https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)/documents/ia_uso/${dia}`

function hojeISO() {
  return new Date().toISOString().slice(0, 10)
}

/** Quantos pedidos já foram feitos hoje (null = não deu para saber). */
async function usoDeHoje(dia) {
  if (!CHAVE_FS) return null
  try {
    const r = await fetch(`${DOC_USO(dia)}?key=${CHAVE_FS}`)
    if (r.status === 404) return 0
    if (!r.ok) return null
    const j = await r.json()
    return Number(j?.fields?.pedidos?.integerValue || 0)
  } catch {
    return null
  }
}

async function somarUso(dia, quantos) {
  if (!CHAVE_FS) return
  try {
    await fetch(`${DOC_USO(dia)}?key=${CHAVE_FS}&updateMask.fieldPaths=pedidos`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fields: { pedidos: { integerValue: String(quantos) } } }),
    })
  } catch {
    // Contador é conveniência: falhar aqui não pode derrubar o pedido.
  }
}

// Regras que valem para QUALQUER marca.
const REGRAS = [
  'Você ajuda a Kelly Albert (KA | Inteligência para Marcas), designer de marca, a montar publicações para o Instagram dos clientes dela.',
  'Você NÃO desenha nada. Você escolhe um MODELO de card entre os que receber e escreve o CONTEÚDO dos campos daquele modelo.',
  'Responda SEMPRE em JSON válido, sem nenhum texto fora do JSON, com exatamente duas chaves:',
  '"cards": uma lista, um objeto por card, cada um com "modelo" (o id exato de um modelo do catálogo) e "valores" (um objeto id-do-campo → valor);',
  '"resumo": uma frase curta, em português, dizendo o que você montou.',
  'REGRAS DURAS, sem exceção:',
  '1. Use SOMENTE ids de modelo que estão no catálogo, escritos exatamente como estão lá.',
  '2. Em "valores", use SOMENTE ids de campo que existem naquele modelo. Não invente campo.',
  '3. Campo com lista de "opcoes": o valor tem que ser um dos "valor" da lista, copiado exatamente. Nunca escreva o rótulo no lugar do valor.',
  '4. Campo com "min"/"max": um número inteiro dentro da faixa.',
  '5. Campo marcado "fotoDaPessoa": NÃO preencha. Quem sobe a foto é a pessoa. Se o card precisar de foto, diga isso no "resumo".',
  '6. Leia o texto de "ajuda" de cada campo: é lá que está a sintaxe de destaque daquela marca (normalmente aspas ou *asteriscos* viram negrito).',
  'COMO ESCREVER: português do Brasil, frases curtas, linguagem simples e direta.',
  'Nada de jargão de agência ("alavancar", "entregar valor", "solução 360"), nada de emoji, nada de hashtag, nada de ponto de exclamação em série.',
  'NUNCA use travessão (— ou –). Quando precisar separar, use "·" ou dois-pontos. É padrão da casa.',
  'Escreva como quem explica para um dono de negócio inteligente que não é de marketing: afirmação clara primeiro, explicação depois.',
  'Destaque POUCO: no máximo uma expressão por card, a que carrega a ideia.',
  'Não invente dado, número, data, prêmio, depoimento nem nome de cliente. Se o pedido não deu o dado, escreva sem ele.',
].join('\n')

// Notas por marca (o que não dá para ler do catálogo).
const VOZ = {
  ka: [
    'Esta marca é a própria KA. Tema: branding, posicionamento, percepção de marca e IA aplicada a marca.',
    'Os cards são blocos de CARROSSEL. Num carrossel completo: o primeiro card é a capa (o gancho, uma frase que para o dedo),',
    'os do meio desenvolvem a ideia (texto, passo numerado, comentário) e o ÚLTIMO é sempre o card de chamada (ka-cta).',
    'Cada card deve se sustentar sozinho e puxar o próximo. Nada de "continua no próximo card".',
    'O negrito nesta marca NÃO troca a cor do texto, então destaque pela palavra certa, não pelo efeito.',
  ].join(' '),
}

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return resposta(405, { erro: 'Método não permitido.' })
  }

  // ⚠️ TENTA TODAS as chaves cadastradas, não só a primeira.
  //
  // Antes isto era `A || B`: com uma ANTHROPIC_API_KEY velha ou colada pela
  // metade, a função parava nela e nunca chegava na
  // ANTHROPIC_API_KEY_CONTRATO, que podia estar boa. Agora cada uma é tentada
  // na ordem e a recusa (401) só é reportada quando TODAS falharam — e a
  // mensagem diz QUAIS nomes foram tentados e o tamanho de cada um, que é o
  // que denuncia chave cortada. Nunca o valor: ele é segredo.
  const chaves = chavesCandidatas()
  if (!chaves.length) {
    return resposta(200, {
      erro:
        'A IA ainda não está configurada. Crie a variável ANTHROPIC_API_KEY no Netlify ' +
        '(Site settings → Environment variables), com escopo incluindo Functions, e publique de novo.',
    })
  }

  let dados = {}
  try {
    dados = JSON.parse(event.body || '{}')
  } catch {
    dados = {}
  }

  const pedido = String(dados.pedido || '').trim()
  const catalogo = Array.isArray(dados.catalogo) ? dados.catalogo : []
  const marca = String(dados.marca || '')
  const marcaNome = String(dados.marcaNome || marca)
  const quantos = Number(dados.quantos) || 0
  const modoFixo = String(dados.modoFixo || '')

  if (!pedido) return resposta(400, { erro: 'Escreva o que você quer criar.' })
  if (!catalogo.length) return resposta(400, { erro: 'Nenhum modelo de card foi enviado.' })

  // Teto do dia (ver o comentário lá em cima).
  const dia = hojeISO()
  const usados = await usoDeHoje(dia)
  if (usados !== null && usados >= TETO_DIA) {
    return resposta(200, {
      erro:
        `O limite de ${TETO_DIA} pedidos à IA por dia foi atingido (é uma trava de custo). ` +
        'Volta amanhã, ou me peça para aumentar o teto.',
    })
  }

  const quantosTexto = modoFixo
    ? 'Devolva EXATAMENTE 1 card, no modelo "' + modoFixo + '" (a pessoa já escolheu esse modelo; não troque).'
    : quantos
      ? `Devolva EXATAMENTE ${quantos} cards.`
      : 'Decida quantos cards a ideia pede, entre 1 e 10. Carrossel costuma ficar bom com 6 a 8.'

  const pergunta = [
    `MARCA: ${marcaNome}`,
    VOZ[marca] ? `SOBRE A MARCA: ${VOZ[marca]}` : '',
    '',
    'MODELOS DISPONÍVEIS (use só estes ids):',
    JSON.stringify(catalogo),
    '',
    quantosTexto,
    '',
    `PEDIDO DA KELLY: ${pedido}`,
  ]
    .filter(Boolean)
    .join('\n')

  try {
    let r = null
    for (const c of chaves) {
      r = await chamar(c.valor, MODELO, pergunta)
      // Modelo inexistente na conta: tenta o de reserva uma vez.
      if (!r.ok && ehErroDeModelo(r.status, r.detalhe) && MODELO !== MODELO_RESERVA) {
        r = await chamar(c.valor, MODELO_RESERVA, pergunta)
      }
      // Só a recusa de chave (401) faz passar para a próxima: sem crédito,
      // limite de uso ou erro do modelo é o mesmo em todas.
      if (r.ok || r.status !== 401) break
    }

    if (!r.ok) {
      return resposta(200, {
        erro: r.status === 401 ? recusouTodas(chaves) : amigavel(r.status, r.detalhe),
      })
    }

    const texto = (r.json?.content || []).map((c) => c?.text || '').join('').trim()

    // A resposta deve ser { cards, resumo }. Se vier "suja", extrai o 1º bloco.
    let out
    try {
      out = JSON.parse(texto)
    } catch {
      const m = texto.match(/\{[\s\S]*\}/)
      if (!m) return resposta(200, { erro: 'A IA respondeu fora do formato. Tente de novo.' })
      try {
        out = JSON.parse(m[0])
      } catch {
        return resposta(200, { erro: 'A IA respondeu fora do formato. Tente de novo.' })
      }
    }

    if (usados !== null) await somarUso(dia, usados + 1)

    return resposta(200, {
      cards: Array.isArray(out.cards) ? out.cards.slice(0, 10) : [],
      resumo: String(out.resumo || '').slice(0, 400),
    })
  } catch {
    return resposta(200, { erro: 'Não deu para falar com a IA agora. Tente de novo em instantes.' })
  }
}

async function chamar(chave, modelo, pergunta) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': chave,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: modelo,
      max_tokens: 8000,
      system: REGRAS,
      messages: [{ role: 'user', content: pergunta }],
    }),
  })
  if (!r.ok) {
    return { ok: false, status: r.status, detalhe: await r.text().catch(() => '') }
  }
  return { ok: true, status: 200, json: await r.json() }
}

/** As chaves cadastradas, na ordem de tentativa, sem repetir valor. */
function chavesCandidatas() {
  const nomes = ['ANTHROPIC_API_KEY', 'ANTHROPIC_API_KEY_CONTRATO', 'ANTHROPIC_API_KEY_ESTUDIO']
  const vistos = new Set()
  const out = []
  for (const nome of nomes) {
    const valor = (process.env[nome] || '').trim()
    if (!valor || vistos.has(valor)) continue
    vistos.add(valor)
    out.push({ nome, valor, tam: valor.length, formato: valor.startsWith('sk-ant-') })
  }
  return out
}

/** Todas as chaves foram recusadas: diz quais, e o que há de errado em cada
 *  uma (tamanho e formato). NUNCA o valor. */
function recusouTodas(chaves) {
  const partes = chaves.map((c) => {
    const pistas = []
    if (!c.formato) pistas.push('não começa com sk-ant-')
    // Uma chave de verdade passa de 100 caracteres; bem menos que isso é
    // quase sempre cópia pela metade.
    if (c.tam < 80) pistas.push(`só ${c.tam} caracteres`)
    return `${c.nome}${pistas.length ? ` (${pistas.join(', ')})` : ` (${c.tam} caracteres)`}`
  })
  const quantas = chaves.length === 1 ? 'A chave' : `Nenhuma das ${chaves.length} chaves`
  return (
    `${quantas} da IA foi aceita pela Anthropic. Tentei: ${partes.join(' · ')}. ` +
    'Gere uma chave NOVA em console.anthropic.com → API Keys → Create Key, copie ela INTEIRA ' +
    '(começa com sk-ant- e passa de 100 caracteres) e cole no Netlify em ANTHROPIC_API_KEY ' +
    '(Site settings → Environment variables, escopo incluindo Functions). Depois publique de novo. ' +
    'O assistente de IA dos contratos usa a mesma chave, então ele deve estar fora do ar também.'
  )
}

function ehErroDeModelo(status, detalhe) {
  return (status === 404 || status === 400) && /model/i.test(detalhe || '')
}

function amigavel(status, detalhe) {
  if (status === 401) {
    return (
      'A chave da IA foi RECUSADA. Quase sempre é a chave copiada pela metade: gere uma nova em ' +
      'console.anthropic.com → API Keys, cole INTEIRA no Netlify e publique de novo.'
    )
  }
  if (status === 400 && /credit|balance|insufficient/i.test(detalhe)) {
    return 'A conta da IA está sem crédito. Adicione crédito em console.anthropic.com → Billing.'
  }
  if (status === 429) return 'A IA atingiu o limite de uso por agora. Tente de novo em instantes.'
  return `A IA respondeu com um erro (${status}). ${String(detalhe).slice(0, 200)}`
}

function resposta(statusCode, corpo) {
  return {
    statusCode,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(corpo),
  }
}
