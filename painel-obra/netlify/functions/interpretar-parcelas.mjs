// Netlify Function: lê a forma de pagamento de um contrato de projeto e diz em
// quantas parcelas o RESTANTE (60%) é dividido. A ENTRADA é sempre 40% do valor
// do projeto (regra fixa do escritório), então aqui só extraímos o restante.
//
// O front manda { valor, texto } por POST e recebe { ok, nRestante, intervaloMeses }.
// A chave da Anthropic fica só aqui no servidor (ANTHROPIC_API_KEY).
// Devolvemos SEMPRE HTTP 200 com { ok, mensagem } para o front mostrar o motivo.

const MODEL = "claude-haiku-4-5";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

const SISTEMA = `Você lê a FORMA DE PAGAMENTO de um contrato de projeto de arquitetura (em pt-BR) e extrai o parcelamento.
REGRA FIXA: a ENTRADA é sempre 40% do valor do projeto (primeira parcela) — você NÃO precisa extrair a entrada.
Sua tarefa é descobrir em quantas parcelas o RESTANTE (os 60% que sobram) é dividido e o intervalo entre elas.
Responda SOMENTE um JSON válido, sem texto antes ou depois, no formato exato:
{"nRestante": 1, "intervaloMeses": 1}
- nRestante: número inteiro >= 1 de parcelas em que o RESTANTE é dividido. Se o contrato disser que o restante é pago de uma vez (à vista / parcela única / na entrega), use 1. Se disser "em 3x", use 3; "6 parcelas", use 6; e assim por diante.
- intervaloMeses: intervalo entre as parcelas, em meses (mensal = 1; a cada 2 meses = 2). Na dúvida, use 1.`;

function chamarAnthropic(apiKey, corpo) {
  return fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify(corpo),
  });
}

function extrairJSON(texto) {
  if (!texto) return null;
  try { return JSON.parse(texto); } catch { /* tenta abaixo */ }
  const m = String(texto).match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch { /* desiste */ } }
  return null;
}

function normalizar(o) {
  if (!o || typeof o !== "object") return null;
  let n = Math.floor(Number(o.nRestante));
  let iv = Math.floor(Number(o.intervaloMeses));
  if (!Number.isFinite(n) || n < 1) n = 1;
  if (n > 60) n = 60;
  if (!Number.isFinite(iv) || iv < 1) iv = 1;
  if (iv > 12) iv = 12;
  return { nRestante: n, intervaloMeses: iv };
}

export default async (req) => {
  if (req.method !== "POST") return json({ ok: false, erro: "method_not_allowed" }, 405);

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return json({ ok: false, erro: "sem_chave",
      mensagem: "A chave da IA não está configurada no servidor. Adicione ANTHROPIC_API_KEY no Netlify e publique de novo." });
  }

  let valor = 0, texto = "";
  try {
    const body = await req.json();
    valor = Number(body?.valor || 0);
    texto = (body?.texto ?? "").toString().slice(0, 6000).trim();
  } catch {
    return json({ ok: false, erro: "body_invalido", mensagem: "Pedido inválido." }, 400);
  }
  if (!texto) return json({ ok: false, erro: "sem_texto", mensagem: "Não há texto de forma de pagamento no contrato para ler." });

  const corpo = {
    model: MODEL,
    max_tokens: 120,
    system: SISTEMA,
    messages: [{ role: "user", content: `Valor do projeto: R$ ${valor}.\nForma de pagamento no contrato:\n"""${texto}"""` }],
  };

  try {
    const resp = await chamarAnthropic(apiKey, corpo);
    if (!resp.ok) {
      const detalhe = await resp.text().catch(() => "");
      const txt = String(detalhe);
      if (resp.status === 401 || resp.status === 403) {
        return json({ ok: false, erro: "chave_invalida", mensagem: "A chave da IA foi recusada (inválida ou expirada). Atualize ANTHROPIC_API_KEY no Netlify." });
      }
      if (/credit|billing|quota|insufficient|balance/i.test(txt)) {
        return json({ ok: false, erro: "sem_credito", mensagem: "A conta da IA está sem créditos. Adicione créditos em console.anthropic.com." });
      }
      if (resp.status === 429 || /rate|overloaded/i.test(txt)) {
        return json({ ok: false, erro: "limite", mensagem: "A IA está ocupada. Aguarde alguns segundos e tente de novo." });
      }
      return json({ ok: false, erro: "anthropic_error", status: resp.status, mensagem: `A IA retornou um erro (${resp.status}). Tente de novo.` });
    }
    const data = await resp.json().catch(() => null);
    const bloco = (data?.content || []).find((b) => b.type === "text");
    const r = normalizar(extrairJSON(bloco?.text));
    if (!r) {
      return json({ ok: false, erro: "sem_resposta", mensagem: "A IA não conseguiu ler o parcelamento. Preencha o nº de parcelas manualmente." });
    }
    return json({ ok: true, nRestante: r.nRestante, intervaloMeses: r.intervaloMeses });
  } catch (e) {
    return json({ ok: false, erro: "falha", mensagem: "Falha de conexão com a IA. Tente de novo.", detalhe: String(e).slice(0, 200) });
  }
};
