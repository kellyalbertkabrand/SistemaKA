// Configurações gerais do app.

// O PAINEL ABRE SEM LOGIN (a KA pediu, dez/2026: "o meu estúdio quero sem
// senha"). Esteve `false` por um dia, depois que links de estúdio na mão de
// clientes revelaram o buraco: apagar o trecho depois da barra
// (".../conecta" → "/") caía na gestão — clientes, cobranças, financeiro.
//
// A saída combinada NÃO é a senha, é o ENDEREÇO: cada marca ganha o próprio
// domínio (`conecta.kellyalbert.com.br`, ver lib/host.ts), onde o painel da
// KA não existe. Lá, apagar o caminho devolve o estúdio da marca.
//
// ⚠️ ENQUANTO OS ENDEREÇOS PRÓPRIOS NÃO ESTÃO NO AR, os links já enviados
// apontam para cá e esta chave em `true` deixa a gestão aberta para quem os
// tem. Assim que cada marca tiver o domínio dela, vale também redirecionar
// `estudiodemarca.kellyalbert.com.br/<marca>` para o domínio da marca: aí o
// link antigo deixa de ser uma porta.
//
// Para TRANCAR de novo, é só voltar para `false` e publicar — a tela de login
// e a volta para o estúdio do cliente continuam prontas.
export const ACESSO_ABERTO: boolean = true
