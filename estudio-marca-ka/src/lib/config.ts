// Configurações gerais do app.

// A GESTÃO exige o login de admin da KA (dez/2026).
//
// Antes isto era `true` ("modo teste"): o painel inteiro abria sem login. Com
// os links dos estúdios na mão de clientes, bastava apagar o trecho depois da
// barra (".../conecta" → "/") para cair na gestão: clientes, cobranças,
// financeiro, leads. Os links JÁ ENVIADOS continuam apontando para cá, então
// o endereço próprio de cada marca (ver lib/host.ts) não resolve sozinho —
// só esta chave fecha a porta de quem já tem o link antigo.
//
// O QUE ISTO **NÃO** FECHA: os estúdios das marcas (/conecta, /forma, …, e os
// endereços próprios), as páginas por token (orçamento, contrato, projeto,
// formulário), os cadastros públicos e o portal da VM. Cliente nenhum precisa
// de login — e nunca vai precisar.
//
// Para DESTRANCAR (se o login do Google falhar e a KA ficar de fora), é só
// voltar para `true` e publicar.
export const ACESSO_ABERTO: boolean = false
