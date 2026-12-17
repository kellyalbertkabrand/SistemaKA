// Netlify Function: lê a cláusula de HONORÁRIOS / FORMA DE PAGAMENTO de um
// contrato de projeto e extrai TODAS as parcelas — o valor de cada uma e quantos
// dias após a assinatura ela vence (0 = na assinatura). O sistema calcula as
// datas reais a partir da data de assinatura informada pela arquiteta.
//
// Front manda { valor, texto } por POST e recebe { ok, parcelas:[{valor,diasApos}] }.
// A chave da Anthropic fica só aqui no servidor (ANTHROPIC_API_KEY).
// Devolve SEMPRE HTTP 200 com { ok, mensagem } para o front mostrar o motivo.

const MODEL = "claude-haiku-4-5";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

const SISTEMA = `Você lê a cláusula de HONORÁRIOS / FORMA DE PAGAMENTO de um contrato de projeto de arquitetura (em pt-BR) e extrai TODAS as parcelas.
Para CADA parcela, extraia:
- valor: o valor em reais (número, ex.: 1872.00). Se o contrato mostra o valor em R$ (ex.: "R$ 1.872,00"), use exatamente esse número. Se só houver percentual, calcule valor = percentual × valor total do projeto.
- diasApos: quantos DIAS após a ASSINATURA do contrato a parcela vence. "na assinatura do contrato" = 0. "30 dias após a assinatura" = 30. "60 dias" = 60, etc. Se o prazo vier em meses, converta (1 mês = 30 dias).
Considere apenas as parcelas do HONORÁRIO DO PROJETO (cláusula de honorários). Ignore multas, juros, reajustes e valores de muro/extra.
Responda SOMENTE um JSON válido, sem texto antes ou depois, no formato exato:
{"parcelas":[{"valor":1872.00,"diasApos":0},{"valor":4680.00,"diasApos":30}]}
Liste as parcelas na ordem de vencimento (menor diasApos primeiro). Se não encontrar parcelamento, devolva {"parcelas":[]}.`;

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
  if (!o || typeof o !== "object" || !Array.isArray(o.parcelas)) return null;
  const parcelas = o.parcelas
    .map((p) => ({
      valor: Math.round((Number(p && p.valor) || 0) * 100) / 100,
      diasApos: Math.max(0, Math.floor(Number(p && p.diasApos) || 0)),
    }))
    .filter((p) => p.valor > 0)
    .slice(0, 36)
    .sort((a, b) => a.diasApos - b.diasApos);
  return { parcelas };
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
    texto = (body?.texto ?? "").toString().slice(0, 8000).trim();
  } catch {
    return json({ ok: false, erro: "body_invalido", mensagem: "Pedido inválido." }, 400);
  }
  if (!texto) return json({ ok: false, erro: "sem_texto", mensagem: "Não há texto de forma de pagamento no contrato para ler." });

  const corpo = {
    model: MODEL,
    max_tokens: 500,
    system: SISTEMA,
    messages: [{ role: "user", content: `Valor total do projeto: R$ ${valor}.\nTexto do contrato (forma de pagamento):\n"""${texto}"""` }],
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
      return json({ ok: false, erro: "sem_resposta", mensagem: "A IA não conseguiu ler o parcelamento. Preencha as parcelas manualmente." });
    }
    return json({ ok: true, parcelas: r.parcelas });
  } catch (e) {
    return json({ ok: false, erro: "falha", mensagem: "Falha de conexão com a IA. Tente de novo.", detalhe: String(e).slice(0, 200) });
  }
};
