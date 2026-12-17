// Registro de atualizações do sistema (changelog).
// SEMPRE que uma mudança for publicada, adicione um item aqui — de forma
// sucinta e clara para o cliente — e atualize a VERSAO (data da publicação).
// É exibido na página pública /atualizacoes, que pode ser enviada ao cliente.

export const VERSAO = '17/12/2026';

export const CHANGELOG = [
  {
    data: '17/12/2026',
    titulo: 'Contrato gera as parcelas no Financeiro (a IA lê o contrato)',
    itens: [
      'No contrato (vinculado a uma obra) há um botão "📊 Parcelas no Financeiro". Ao clicar, a IA LÊ o contrato e extrai TODAS as parcelas exatamente como estão lá — cada valor e quando vence (ex.: na assinatura, 30, 60, 90, 120 dias).',
      'Você informa a data da assinatura; o sistema calcula as datas de cada parcela e mostra a lista para você conferir/ajustar antes de gerar.',
      'As parcelas aparecem no Financeiro daquela obra, editáveis como sempre. Vale para contratos novos e antigos; se a obra já tiver parcelas, o sistema pergunta antes de substituir (não duplica).',
      'Logo após gerar, aparece um botão "↩ Desfazer" que apaga as parcelas criadas por aquele contrato (restaurando o que havia antes).',
    ],
  },
  {
    data: '16/12/2026',
    titulo: 'Briefing completo e mais fácil de ler',
    itens: [
      'Ao ver as respostas do briefing (na tela, no PDF e na impressão), agora aparecem TODAS as perguntas do formulário — não só as que o cliente respondeu.',
      'As perguntas que o cliente deixou em branco aparecem marcadas como "(não respondido)", com fundo cinza, para você achá-las rápido e ter o formulário completo em mãos na reunião.',
      'Um resumo no topo mostra quantas perguntas foram respondidas (ex.: "24 de 25 · 1 em branco").',
      'Leitura mais clara: cada pergunta ganhou um destaque (grifado laranja) e mais separação da resposta.',
      'Correção: o botão "Ver respostas" que às vezes não abria (principalmente no segundo briefing) agora abre sempre.',
    ],
  },
  {
    data: '25/11/2026',
    titulo: 'Contrato salva sozinho',
    itens: [
      'Assim que o contrato é gerado, ele já fica salvo — e qualquer alteração que você fizer no texto é gravada automaticamente, sem precisar clicar em "Salvar".',
      'Um aviso mostra o estado: "Editando…", "Salvando…" e "Salvo automaticamente ✓".',
      'O PDF gerado agora não corta mais o texto no meio (nem no computador nem no celular) e baixa certinho em cada aparelho.',
    ],
  },
  {
    data: '24/11/2026',
    titulo: 'Ajustes nos contratos',
    itens: [
      'Botão "Baixar PDF" (e "Salvar e PDF") agora gera um arquivo PDF de verdade, com o logo no topo e o rodapé (endereço + página X/Y) em todas as páginas — funciona no computador e no celular, sem depender da impressão do navegador.',
      'Todos os contratos passam a ter o logo do escritório centralizado no cabeçalho e, no rodapé, o número da página (ex.: 1/5) e o endereço do escritório.',
      'Modelo "Projeto": o item 4.3 (impostos trabalhistas sobre a mão de obra) passou a ser responsabilidade do CONTRATANTE.',
      'Cláusula de autorização de uso de imagem (fotos e vídeos para portfólio, redes sociais e divulgação) presente nos três modelos de contrato.',
    ],
  },
  {
    data: '24/11/2026',
    titulo: 'Cadastro do cliente mais completo',
    itens: [
      'O cadastro do cliente agora inclui RG / Inscrição Estadual, estado civil, profissão e o endereço da obra.',
      'No link que o cliente preenche, esses campos já aparecem — assim os dados para o contrato chegam prontos, sem precisar completar depois.',
      'O endereço residencial e o endereço da obra ficam separados e aparecem na ficha, no PDF e no envio por WhatsApp do cliente.',
      'Nos contratos (Projeto e Execução, Projeto e Administração), ao escolher o cliente já entram sozinhos RG, estado civil, profissão, CPF, endereço e também o endereço da obra.',
    ],
  },
  {
    data: '12/11/2026',
    titulo: 'Lixeira: recupere o que foi excluído',
    itens: [
      'Nova Lixeira (no menu inicial): tudo que você excluir — etapas e lançamentos — vai para lá em vez de sumir.',
      'Na Lixeira você pode "Restaurar" um item (volta para onde estava, o lançamento com a nota fiscal) ou "Excluir definitivamente".',
      'Botão "Esvaziar lixeira" para limpar de uma vez quando quiser.',
      'Ao excluir, continua aparecendo a barra "↩ Desfazer" para restaurar na hora; e editar etapa/lançamento ou mudar status também tem o "Desfazer".',
    ],
  },
  {
    data: '12/11/2026',
    titulo: 'Totais dos lançamentos e relatório de andamento',
    itens: [
      'No fim da lista de lançamentos agora aparece o total: Pago, Pendente e Total geral.',
      'A tabela de etapas ganhou uma linha de Total (orçado e realizado somados).',
      'Novo "Relatório da obra (PDF)" com gráficos de Orçado × Realizado por etapa e a economia — pronto para enviar ao cliente. São dois tipos: "Acompanhamento" (para ir acompanhando) e "Finalização" (relatório de fechamento, com o resultado final).',
      'Os relatórios agora trazem também um gráfico de resumo do orçamento (quanto já foi usado × economia).',
    ],
  },
  {
    data: '12/11/2026',
    titulo: 'Microfone mais estável (principalmente no iPhone)',
    itens: [
      'Ao apertar "Parar", o sistema processa na hora o que você falou e o botão volta para "Falar" — antes, no iPhone, o botão às vezes travava em "Parar" e o microfone ficava ligado.',
      'O microfone agora é desligado de forma garantida ao parar.',
    ],
  },
  {
    data: '12/11/2026',
    titulo: 'Percentual de gestão padronizado em todas as obras',
    itens: [
      'O campo "Percentual do escritório — gestão (%)" agora aparece em TODAS as obras, tanto no cadastro quanto em "Editar obra" — não some mais em obra "sem gestão".',
      'A caixa "Administração" no painel passa a aparecer sempre que a obra tiver um percentual definido.',
    ],
  },
  {
    data: '12/11/2026',
    titulo: 'Mudar o status de um lançamento por voz/IA',
    itens: [
      'Agora dá para mudar o status de um custo já lançado falando ou escrevendo — ex.: "marcar a fundação da Argamazza como paga".',
      'A IA identifica o lançamento e mostra qual é (fornecedor e valor) para você confirmar antes de mudar — nunca altera sozinho.',
      'Se houver mais de um parecido, o sistema deixa você escolher qual.',
    ],
  },
  {
    data: '06/11/2026',
    titulo: 'Indicador de Administração na obra',
    itens: [
      'As obras com gestão agora mostram um indicador "Administração" com o valor do honorário de gestão (o seu percentual aplicado sobre a obra).',
      'Ele fica ao lado dos outros indicadores, mas é separado — não entra na soma do "Pago".',
      'O percentual continua sendo definido em "Editar obra" (campo "Percentual do escritório — gestão").',
    ],
  },
  {
    data: '16/10/2026',
    titulo: 'Atalho do cliente no Android abre como aplicativo',
    itens: [
      'No Android, ao adicionar o link do cliente à tela inicial, ele agora instala como um aplicativo de verdade (tela cheia) que abre direto na página da obra — sem cair no login nem pedir senha.',
      'No iPhone continua igual: o atalho abre direto o acompanhamento da obra.',
      'O link do cliente agora tem dois botões de WhatsApp: "Enviar link (1ª vez)" (manda o link com o passo a passo para salvar como app — deixando claro que instalar é opcional e que o link funciona sempre só clicando) e "Avisar novidade" (mensagem curta para avisar o cliente quando a obra for atualizada, com um campo opcional para dizer o que mudou). Valem para qualquer obra, nova ou já existente.',
      'A mensagem do primeiro envio também orienta o cliente caso não apareçam os "três pontinhos" no Android (abrir no Chrome / Samsung Internet).',
    ],
  },
  {
    data: '15/10/2026',
    titulo: 'Clientes: exportar em PDF e enviar por WhatsApp',
    itens: [
      'Cada cliente tem o botão "📄 PDF": baixa os dados completos (contato + contrato) num PDF com a marca do escritório.',
      'Novo botão "📲 Enviar dados": abre o WhatsApp com os dados do cliente já prontos para enviar.',
      'O botão de WhatsApp de contato agora se chama "Conversar" (abre a conversa com o cliente).',
    ],
  },
  {
    data: '06/10/2026',
    titulo: 'Atalho do link do cliente no celular abre direto',
    itens: [
      'Ao adicionar o link do cliente à tela de início do celular, o atalho agora abre direto a página da obra — sem pedir login/senha.',
    ],
  },
  {
    data: '01/10/2026',
    titulo: 'Lançar custo por voz/IA mais estável',
    itens: [
      'Quando a IA não consegue organizar o lançamento, o sistema agora mostra o motivo exato (ex.: aguarde e tente de novo) em vez de uma mensagem genérica.',
      'Mais robustez: se a primeira tentativa falhar, o sistema tenta novamente automaticamente antes de avisar.',
    ],
  },
  {
    data: '22/09/2026',
    titulo: 'Briefing do projeto online',
    itens: [
      'Nova aba Briefing: gere um link e envie ao cliente para ele preencher o briefing do projeto direto pelo celular.',
      'O formulário reúne o perfil dos moradores, estilo e fachada, e os ambientes da casa — com perguntas de múltipla escolha e campos para descrever cada detalhe.',
      'Salvamento automático: as respostas vão sendo guardadas enquanto o cliente preenche — nada se perde se ele fechar e voltar depois.',
      'Você só precisa gerar o link. Cada briefing mostra se está "Em preenchimento" ou "Concluído".',
      'As respostas chegam prontas no sistema: abra "Ver respostas" para ler tudo organizado por seção.',
      'Baixe o briefing em PDF (botão "Baixar PDF") — pronto para imprimir, salvar ou anexar ao projeto.',
      'Você pode vincular o briefing a uma obra e apagar um briefing quando quiser.',
    ],
  },
  {
    data: '18/09/2026',
    titulo: 'Contratos no sistema',
    itens: [
      'Nova aba Contratos com três modelos: Projeto e Execução, Projeto, e Administração de Obra.',
      'Escolha o modelo, selecione o cliente (os dados do cadastro entram sozinhos) e complete os dados da obra e os valores.',
      'O contrato é gerado pronto, com o valor por extenso automático, e pode ser editado direto na tela (botão "Editar contrato").',
      'Baixe em Word (editável) ou imprima / salve em PDF — com as páginas numeradas.',
      'A última cláusula fica sempre junto do espaço das assinaturas (não se separa entre páginas).',
      'Contratos salvos: cada contrato fica guardado (dados + edições) para reabrir, ajustar e baixar de novo; salvar de novo atualiza o mesmo contrato.',
      'Vínculo com a obra: o contrato pode ser ligado a uma obra e aparece também no painel dela.',
    ],
  },
  {
    data: '20/08/2026',
    titulo: 'Financeiro mais claro e controle do projeto',
    itens: [
      'Ao marcar uma parcela como paga (ou registrar um pagamento), a tela não "sobe" mais para o topo — fica no ponto onde você está.',
      'Acrescentar um serviço ficou simples: basta "+ Adicionar parcela" e informar o valor. O total e o saldo se ajustam sozinhos, sem precisar refazer o plano nem mexer nas parcelas já pagas.',
      'Novo controle interno do pagamento do projeto nas obras com gestão: você controla as parcelas do projeto só para o escritório — não aparece no painel do cliente e não se mistura com os valores da obra.',
      'Parcela em aberto aparece em vermelho bem claro; fica verde só quando você marca como paga.',
      'Financeiro repaginado (principalmente no celular): cada obra num card destacado, com selo de situação (Quitado / Falta R$X) e cor por status; as parcelas ficaram mais organizadas e fáceis de ler.',
    ],
  },
  {
    data: '18/08/2026',
    titulo: 'Tipo de serviço: com ou sem gestão de obra',
    itens: [
      'Ao criar ou editar uma obra dá para escolher o tipo de serviço: "com gestão de obra" (painel completo, como antes) ou "sem gestão de obra" (só projeto).',
      'No modo "sem gestão", o painel do cliente fica enxuto, com apenas: controle de pagamento do projeto, imagens das visitas técnicas e arquivos do projeto.',
      'Pagamento do projeto: escolha "à vista" ou o número de parcelas. O sistema gera as parcelas automaticamente no Financeiro — dá para ajustar a data e a forma de cada uma e marcar como paga ou em aberto. O cliente vê cada parcela com data, forma e status.',
      'Parcelas totalmente editáveis no Financeiro: mudar o valor de cada parcela, adicionar uma parcela (ex.: um pagamento a mais num mês), remover ou refazer o plano em N parcelas iguais.',
      'Botão "Cobrar" em cada parcela: abre o WhatsApp com a mensagem pronta (obra, parcela, valor, vencimento, Pix e link do cliente).',
    ],
  },
  {
    data: '17/08/2026',
    titulo: 'Downloads no painel do cliente e link por WhatsApp',
    itens: [
      'Painel do cliente: botão para baixar as fotos de cada visita técnica num único arquivo (ZIP), além de um "Baixar todas" com as fotos de todas as visitas de uma vez.',
      'Painel do cliente: botão para baixar os arquivos do projeto (plantas, PDFs) em um único ZIP.',
      'Link do cliente: novo botão "Enviar por WhatsApp" que já monta a mensagem com o nome da obra, o link do acompanhamento e o passo a passo para o cliente salvar o painel como um app na tela inicial (iPhone e Android).',
    ],
  },
  {
    data: '11/08/2026',
    titulo: 'Lançamentos mais fáceis no celular',
    itens: [
      'Cada lançamento (custo) da obra passa a ter o campo Fornecedor: dá para escolher da lista de fornecedores cadastrados ou escrever um novo na hora.',
      'Lista de lançamentos em cartões, sem aquela rolagem para os lados no celular: toque em um lançamento e abre um popup com todas as informações.',
      'Edição do lançamento no popup, com campos grandes — dá para ver o que está digitando.',
      'O fornecedor também aparece na planilha exportada.',
    ],
  },
  {
    data: '08/08/2026',
    titulo: 'Visual, celular e navegação',
    itens: [
      'Versão para celular revisada: menu em tela cheia (estilo app) com botão de fechar, e caixas e textos mais compactos e harmônicos.',
      'Botões padronizados: mesma altura em toda a linha e botão de WhatsApp na cor oficial (verde) com texto branco, em todo o sistema.',
      'Financeiro: resumo geral destacado (soma de todos os clientes) e bloco "Controle de pagamentos" em verde, com o selo "Pagamento realizado".',
      'Página de Atualizações do sistema (esta) e botão de voltar ao início nas páginas.',
    ],
  },
  {
    data: '06/08/2026',
    titulo: 'Financeiro e cobrança',
    itens: [
      'Nova aba Financeiro: total a pagar, recebido e saldo de cada obra num só lugar, com o resumo geral de todos os clientes.',
      'Controle de pagamentos por obra: registro dos recebimentos, com destaque em verde e selo "Pagamento realizado".',
      'Relatório de reembolso do cliente em PDF e em Excel, por período ou completo.',
      'Botão de WhatsApp nos clientes e fornecedores, abrindo a conversa já com uma saudação.',
      'Fornecedor: campo Vendedor (contato) e campo CPF/CNPJ.',
      'Máscaras automáticas de CPF/CNPJ e telefone, e verificação de e-mail com sugestão de correção.',
      'Backup completo (planilhas + fotos + notas fiscais + arquivo técnico) e opção de importar; backup automático no banco de dados.',
      'Painel do cliente mais enxuto, com o controle de pagamentos espelhado.',
    ],
  },
  {
    data: '03/08/2026',
    titulo: 'Reembolso e cadastros',
    itens: [
      'Modelo financeiro: o escritório adianta os fornecedores e o cliente reembolsa + honorário de gestão (percentual por obra).',
      'Marcação de itens pagos direto pelo cliente (não entram no reembolso, mas geram honorário).',
      'Relatório de reembolso por período, com os dados de pagamento (Pix) do escritório.',
      'Link de autocadastro para cliente e fornecedor; edição de fornecedor; campo de endereço.',
      'Relatório do cliente passa a ser baixado como PDF (evita erros de impressão).',
    ],
  },
  {
    data: '24/07/2026',
    titulo: 'Aplicativo no celular',
    itens: [
      'Ícone e nome na tela inicial do celular: o sistema abre como um app, em tela cheia.',
    ],
  },
  {
    data: '23/07/2026',
    titulo: 'Painel do cliente e projeto da obra',
    itens: [
      'Painel do cliente modernizado, em cards, com a seção "Fases da obra".',
      'Fotos das visitas e notas fiscais visíveis para o cliente; a nota abre em tela cheia.',
      'Projeto da obra (link ou arquivo) no painel do arquiteto e do cliente.',
      '"Esqueci minha senha" no login e abertura do painel do cliente em nova aba.',
      'Mais desempenho: a obra abre na hora e as fotos carregam em segundo plano.',
    ],
  },
  {
    data: '22/07/2026',
    titulo: 'Fotos e exportação',
    itens: [
      'Galeria de fotos das visitas com carrossel e download.',
      'Exportação em Excel com os anexos (notas fiscais e fotos); edição de etapas.',
    ],
  },
  {
    data: '21/07/2026',
    titulo: 'Base do sistema',
    itens: [
      'Logo oficial da Schramm no login, na navegação e no painel do cliente.',
      'Tela inicial em menu, com Painel de Obras, Clientes e Fornecedores.',
      'Cadastro de cliente com dados para contrato; anexo de recibo/nota fiscal por lançamento.',
      'Base de dados migrada para o Firebase, deixando o sistema mais estável.',
    ],
  },
];
