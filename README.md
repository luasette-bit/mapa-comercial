# Mapa Comercial · PRG Software

Sistema interno da equipe comercial para mapear administradoras de condomínio por cidade e por região.

- Tela: `index.html`, `app.css`, `app.js` (publicados pelo GitHub Pages).
- Dados e login: Supabase (projeto "Comercial PRG"). Sem login, o banco não mostra nada.
- Busca nas fontes públicas (lista de empresas por cidade, Receita Federal, localização): função `buscar-administradoras` no Supabase.
- Início: saudação pelo horário (bom dia, boa tarde, boa noite) com uma frase do dia, agenda de hoje, contatos do dia e o quadro resumido.
- Administradoras: ficha de cada administradora (tabela `fichas`) e cada contato registrado (tabela `registros`, com `detalhe` do resultado e `canal`: ligação, WhatsApp ou e-mail). O primeiro contato com a administradora conta como contato novo; os seguintes, como follow-up.
- Vendas: quadro de negócios por funil (tabelas `funis`, `etapas`, `negocios`, `negocio_produtos`, `produtos`, importadas do Agendor). O funil SCC é o quadro oficial das administradoras; a aba Administradoras virou lista, filtrada pelas etapas do SCC. Ganho leva o negócio para a etapa com `resultado = 'ganho'` e guarda a etapa de antes em `negocios.etapa_anterior_id` (o "Reabrir" volta para ela). Registrar um contato na ficha move o negócio do SCC (gatilho `registro_move_negocio`). Ir para "Follow-up semestral" marca um retorno daqui a 6 meses.
- Ficha: painel com Tarefas (`tarefas`), Negócios (`negocios`) e Contatos (`contatos`), buscados por `ficha_id` só quando a ficha abre e guardados até mudar. O retorno da ficha (`fichas.retorno_em`) acompanha a tarefa pendente mais próxima: concluir a tarefa que era o retorno passa para a próxima (ou deixa vazio); uma tarefa nova mais próxima vira o retorno; um retorno marcado por fora não é apagado.
- Como falar: a ficha junta números e e-mails sem repetir, com a origem de cada um (site, contato, ficha, CNPJ), e botões de WhatsApp (wa.me), Ligar e E-mail (mailto com assunto padrão). WhatsApp da empresa: `empresas.whatsapp` (do site); se não houver, celular do CNPJ (DDD + 9 dígitos começando com 9). Fixo não ganha WhatsApp. A view `mapa` traz `whatsapp` e `whatsapp_em`.
- Rota: a tela atual fica no endereço (`#/vendas?funil=SCC&status=ganho`, `#/adms?ficha=ID`, `#/mapeamento?emp=CNPJ`...). F5 volta para o mesmo lugar; tela, ficha e empresa entram no histórico (botão Voltar), filtros só trocam o endereço.
- Abertura: o app é desenhado uma vez; quando chegam dados, `renderDados()` troca só os pedaços (`data-pedaco`) que mudaram, sem repetir animação de entrada.
- Versão: o app confere `index.html` sem cache (ao abrir, ao voltar para a aba e a cada 30 min). Ao abrir troca sozinho para a versão nova (uma vez por versão); com o app aberto mostra o aviso "Atualizar agora". Ao publicar, suba o número em `<meta name="versao">` e nos `?v=`.
- Registrar contato em duas etapas na mesma tela: 1. Cadastro (campos agrupados: a administradora, quem atende, como falar) e 2. Registrar contato (registro à esquerda; resumo do cadastro e últimos contatos à direita). Abre no Cadastro enquanto ninguém atendeu de verdade (sem contato contado, sem `contato_anterior` e etapa SCC antes de Contato); depois abre direto no registro. "Editar dados" abre só o cadastro. O cadastro e o contato são salvos juntos.
- Negativa: destino obrigatório. Follow-up semestral marca o retorno (padrão: daqui a 6 meses em dia útil, ajustável) e move o negócio para a etapa 4; Sem interesse limpa o retorno e deixa o negócio na etapa 5 (o gatilho já move).
- Administradoras: aba Sem interesse (etapa SCC de ordem 5), fora das listas de trabalho; depois de 1 ano desde `etapa_desde` a ficha aparece como pronta para retomar, e só volta com "Retomar contato" (vai para a etapa Contato).
- Registrar contato: uma escolha só (Sem contato, Consegui contato, Demo agendada, Demo realizada, Negativa) + "Só anotação". Registros antigos mantêm detalhe/rótulo. "Sem contato" não conta como contato novo nem follow-up a partir de 25/11/2026 (`SEM_CONTATO_NAO_CONTA_DESDE`).
- Demo realizada: exige dia/hora, sistema, condomínios, responsável e cidade/UF; vai para o Painel de Demonstrações Realizadas (relatório da semana) com o cartão novo em destaque.
- Desempenho: as fichas vêm só com as colunas usadas; o texto das anotações importadas do Agendor é buscado ao abrir a ficha. Datas usam um `Intl.DateTimeFormat` só, com cache por timestamp; listas filtradas e contagens ficam guardadas até os dados (`S.dv`), a busca ou o filtro mudarem; a busca espera 200 ms depois da última tecla. Os dados ficam guardados em memória (a Agenda usa as mesmas fichas da lista; perfis, listas e equipe são buscados uma vez); só busca de novo depois de salvar, pelo "Atualizar dados" do menu ou ao voltar para a aba depois de 10 minutos. Vendas troca só o quadro ao mudar filtro ou negócio; o painel da ficha troca só a si mesmo. O histórico mostra 20 registros por vez.
- Agenda: o próximo retorno fica em `fichas.retorno_em` (e `retorno_nota`); as demonstrações agendadas vêm de `fichas.demo_em`. Avisos 5 minutos antes pelo navegador (`sw.js` só mostra as notificações, não guarda cache).
- Relatórios: diário, semanal e mensal, montados com os registros; observações e correções de números ficam em `relatorios`, e o ponto de partida do acumulado em `acumulado_base`. "Baixar PDF" usa a impressão do navegador.
- Quem cria conta pela tela de entrada fica aguardando aprovação em Equipe.
- A cada publicação, troque só o número da meta `versao` no `index.html` (e o `?v=` dos arquivos).

## Sistemas reconhecidos (v42)
- O nosso sistema aparece como **SCC Online (PRG)** (antes "Omeupredio (PRG)"; o Omeupredio é o app que vem com ele). Quem usa aparece com o selo "Já é cliente · SCC Online". A detecção continua pelo link do portal omeupredio.com.br.
- Novos: **Seu Condomínio** (seucondominio.com.br e appseucondominio.com.br) e **Alterdata** (portal Immobile Web / Condomínio Up, immobileweb.com.br).
- Banco: 13 empresas e 1 marcação renomeadas de "Omeupredio (PRG)" para "SCC Online (PRG)"; as 442 empresas cujo site não tinha link de sistema voltaram para a fila de verificação.
- Campo "Sistema" da ficha virou lista de escolha (com "Outro sistema…"). Nomes diferentes para o mesmo sistema viram o nome oficial (ex.: "Cond21" e "Group" → "Group Software (Condomínio21)"), então não há concorrente repetido. Entraram ApControle, BR Condomínios, Datadigitos, Icondev, Syndkos, Systemar e Sem sistema. As 14 fichas que estavam escritas de outro jeito foram padronizadas no banco; quando havia dois sistemas no mesmo texto, o detalhe foi para "Informações adicionais".

## Concorrência (v43)
- Aba **Concorrência**: brechas (atacar hoje), movimentos (ficar sabendo) e um resumo por concorrente (portal no ar ou não, quedas em 6 meses, notícias).
- **Vigia automático** (função `vigiar-concorrencia`, agendada no pg_cron a cada 15 minutos):
  - testa os portais dos concorrentes (até 3 endereços por sistema, tirados dos links reais dos sites das administradoras); sem resposta em 2 testes seguidos = brecha "portal fora do ar"; quando volta, a brecha fecha e vale por mais 14 dias;
  - a cada 2 horas procura notícias no Google Notícias: problema (instabilidade, apagão, vazamento, reajuste...) = brecha; lançamento, parceria, mudança na empresa = movimento;
  - a cada 6 horas lê o blog da Almah (único concorrente com feed aberto).
- O Reclame Aqui bloqueia leitura automática; o que aparecer lá entra pelo botão "Registrar à mão".
- **Lista de ligação da brecha**: fichas e empresas do mapeamento que usam aquele sistema, com "Ligar e registrar" (abre a ficha já no registro; empresa sem ficha ganha ficha na hora).
- **Marcação no banco** (gatilho `registro_marca_brecha`): todo contato com administradora que usa o sistema da brecha, dentro do prazo, ganha `registros.brecha_id`; demonstração e contrato até 60 dias depois herdam a brecha do contato que abriu a conversa. O relatório (semana/mês) mostra uma seção "Brechas da concorrência".
- **Início**: card de alerta quando há brecha aberta; sem brecha, mostra a última novidade.
- Nome oficial dos sistemas garantido no banco (função `nome_oficial_sistema` + gatilhos em fichas, empresas, marcações e concorrência): "Almah" vira "Almah Condos", "Cond21" vira "Group Software (Condomínio21)" etc.
- **Funções do time**: no cadastro a pessoa escolhe SDR, Vendedor, Pós-vendas ou Gestor (`perfis.funcao`); a Equipe mostra e troca a função. "Papel" continua sendo o acesso (próprios dados ou vê tudo).

## Concorrência completa (v45)
- Cada brecha mostra: o que aconteceu (texto montado pelo sistema nas quedas; resumo nas notícias), fatos (início, duração, quedas em 6 meses), **Como usar na ligação** (roteiro editável pelo time), **O que as administradoras disseram** (anotações das ligações, tabela `concorrencia_notas`) e o resultado da brecha.
- Movimentos têm resumo, **Para vendas** e **Para o pós-venda**, editáveis (`editar_texto_evento`).
- Resumo automático só para links diretos (blog, registros à mão): o vigia guarda a descrição oficial da página (meta description). Os links do Google Notícias não levam direto à matéria; o resumo dessas fica para o time escrever.
- **Abertura animada** da página (toda vez que entra na Concorrência; cobre a tela no clique, antes de a página aparecer; pula com Esc ou clique): o globo da marca passa pelos concorrentes com a situação real de cada um (quem tem brecha fica mais tempo e em vermelho) e termina no total de brechas abertas.


## Indicadores Comerciais (v47)
- Aba **Indicadores** no menu: central de indicadores para a gestão. Página nova; Relatórios diário, semanal e mensal não mudaram.
- Tudo é calculado sozinho; só as **metas** são digitadas (botão "Metas e parâmetros", só para admin ou função Gestor). Meta inicial gravada: 6 demos agendadas por mês. Meta em branco = sem meta (nada é inventado).
- Fontes: `registros` (tentativas = Sem contato, Consegui contato, Negativa e Demo agendada, em qualquer canal; contato efetivado = tentativas menos Sem contato; contrato = registro Contrato fechado), `demos` (histórico de demonstrações), `negocio_etapas` (histórico de etapas do funil SCC, para propostas) e `metas_comerciais`.
- Banco (migração `indicadores_comerciais`):
  - `demos`: cada agendamento é uma linha. Gatilho em `fichas.demo_em` (data no futuro = agendamento; data diferente com uma demo aberta = reagendamento, que fecha a anterior como `reagendada` e liga a nova em `reagendada_de`, sem contar de novo). Gatilho em `registros`: Demo agendada garante a linha aberta; Demo realizada fecha a aberta como `realizada` (ou cria uma já realizada). As 38 demos realizadas anteriores entraram como `origem = historico`, apresentadas pelo Leonardo, sem data de agendamento.
  - `registros.apresentador`: quem apresentou a demo (campo "Quem apresentou" em Demo realizada: Leonardo ou Matheus cobrindo férias). Na tabela de demonstrações dos Indicadores dá para corrigir quem apresentou e marcar "Não aconteceu" nas demos que passaram da data sem resultado.
  - `negocio_etapas`: gatilho grava cada mudança de etapa de negócio com data. As etapas atuais vindas do Agendor entraram como `origem = importado` (data = `etapa_desde`).
  - `metas_comerciais`: chave/valor; lê quem está liberado, grava só a gestão (`eh_gestao()`).
  - Os gatilhos nunca bloqueiam o registro: se algo falhar, só avisam no log.
- Quem conta o quê: a SDR conta tentativas, contatos e demos agendadas (`usuario_id` / `agendada_por`); quem apresenta conta demos realizadas, propostas e contratos (pelo `apresentador` da última demo realizada da ficha). O Matheus aparece no filtro como Gestor (sem conta) só pelas demos que apresentou.
- Funil por empresa: cada administradora conta uma vez em todas as etapas que alcançou até o fim do período; proposta e contrato só entram para quem teve demo realizada.
- Filtros: Dia, Semana, Mês, Ano e Personalizado (com ← →), e Responsável. Tudo na página usa o mesmo período e responsável. Compara com o período anterior do mesmo tamanho (no período em andamento, até o mesmo dia).
- Atualização: busca de novo ao abrir a aba (se passou 1 minuto), a cada 2 minutos com a aba aberta, no botão Atualizar e no "Atualizar dados" do menu.
- Exportação: "Baixar PDF" (impressão do navegador, só o conteúdo) e "Baixar Excel" (SheetJS carregado na hora: Resumo, Funil, Por responsável, Evolução, Demonstrações).

## Oportunidades (v48)
- Aba **Oportunidades** no menu: administradoras que tiveram demo realizada (tabela `demos`) e ainda não fecharam. Abas: Em negociação, Retomar depois (com aviso quando chega o dia), Negaram e Fecharam.
- Cada contato pós-demo vai para `oportunidade_contatos` com quem fez (`usuario_id`): a SDR e o vendedor aparecem com selos diferentes no histórico. "Como ficou?": Em negociação, Deixou para depois (data para retomar), Negou (motivo obrigatório: preço, contrato com o sistema atual, não é o momento, faltou funcionalidade, não gostou do sistema (uso ou visual), não viu vantagem sobre o atual, escolheu outro sistema, parou de responder, outro) ou Fechou contrato.
- A situação atual fica em `oportunidades` (sem linha = em negociação). Fechou contrato chama `fechar_oportunidade()`, que grava o registro de Contrato fechado (entra nos Relatórios e Indicadores).
- A lista vem de `lista_oportunidades()` (security definer, só para quem está liberado), porque o vendedor não enxerga as fichas da SDR pela regra normal. Ela devolve só o necessário para negociar: nome, cidade, sistema, condomínios, responsável, telefones, WhatsApp e e-mail.
- Não usa as etapas importadas do Agendor.

## Início do vendedor (v61)
- Quem tem a função **Vendedor** abre o sistema numa tela própria: saudação com as demos e retomadas do dia, as demonstrações de hoje em destaque (sistema, tamanho, responsável, contato, quem agendou e a anotação da SDR), as próximas demos, demos sem resultado, a semana (demos, retomadas das Oportunidades e retornos dele), Concorrência agora (brecha ativa + quantas administradoras que já viram a demo usam aquele sistema), Retomar hoje e Seu mês.
- Menu do vendedor sem Mapeamento, Região e Listas.
- Dados: `agenda_vendedor()` (security definer, só o necessário das fichas da SDR). "Registrar resultado" chama `resultado_demo()`: Aconteceu grava o registro de Demo realizada na ficha da SDR (os relatórios dela continuam certos) com o vendedor como apresentador; Reagendar muda a data da demo; Não aconteceu marca a demo.
- As classes das telas de Indicadores que tinham o mesmo nome do Início (in-cab, in-cartao, in-data, in-eixo, in-grade, in-trilho) passaram a se chamar bi-*.

## Pós-vendas (v62)
- Quem tem a função **Pós-vendas** abre o sistema numa tela própria: visitas e ligações de hoje em destaque (endereço, contato, desde quando é cliente, produtos que já usa, o que dá para oferecer, Como chegar e WhatsApp), visitas sem resultado, próximas, a semana, Clientes que precisam de atenção (insatisfeitos ou 90+ dias sem contato), Produtos adicionais (funil de Serviços Adicionais + sugestão de venda) e Sua carteira.
- Aba **Clientes** (pós-vendas e admin): a carteira = fichas no Funil de Acompanhamento, vinda de `carteira_clientes()` (security definer). Na ficha do cliente: como está (Para contatar, Em acompanhamento, Satisfeito, Insatisfeito, via `situacao_cliente()`), produtos que já usa (`cliente_produtos`), marcar visita ou ligação e o histórico.
- `visitas`: visita presencial ou ligação de acompanhamento, com resultado e como o cliente ficou. As da pessoa aparecem também na Agenda (verde).
- Menu do pós-vendas: Início, Agenda, Clientes, Vendas e Administradoras.

## v63 — PDF dos relatórios em A4 em pé
- O "Baixar PDF" dos relatórios (dia, semana, mês) monta um PDF próprio em A4 em pé, no layout do Resumo Semanal: capa com a data grande, Observações, Resultados, Ligações do Dia (só no diário), Em destaque, e no semanal/mensal o Acumulado, Contratos Fechados e o Painel de Demonstrações Realizadas.
- Fontes Sora (títulos e números) e Plus Jakarta Sans (texto), carregadas só na hora de baixar.
- Os blocos são medidos e distribuídos nas páginas sem cortar cartões; se a última página ficaria quase vazia, usa uma versão um pouco mais compacta.
- Margem 0 na página: o navegador não imprime endereço e data; o rodapé é do próprio relatório.
- As brechas da concorrência saíram dos relatórios.

## v64 — Corrigir contato pelo relatório
- Na tabela de ligações dos Relatórios, cada contato seu tem o botão **Editar**: dá para trocar o resultado (Sem contato, Contato realizado, Negativa, Só anotação) e reescrever a anotação. Negativa pede o destino (Follow-up semestral com data, ou Sem interesse), igual ao registro novo.
- Registros de demonstração e contrato: só a anotação é editável.
- Banco: gatilhos `registro_corrigido_*` atualizam a ficha e o negócio quando o resultado muda (só avançam, como no registro novo).
- "Conversei" / "Consegui contato" passou a se chamar **Contato realizado**.
- Banco: "sem_contato" aceito em `registros.detalhes` (o Salvar com "Sem contato" falhava).

## v65 — Calendário de escolher data no visual da Agenda
- Todos os campos de data (e data com hora) usam um calendário próprio no computador: grade igual à da Agenda, dia escolhido em azul, hoje destacado, pontinho roxo nos dias que já têm retorno ou demo, atalhos (Amanhã, 1 semana, 1 mês, 6 meses), Limpar / Hoje / Escolher. Campos com hora ganham o campo Hora dentro do calendário.
- O campo mostra o dia da semana ao lado da data (some em campo estreito). Continua dando para digitar a data.
- No celular fica o calendário do próprio aparelho.
- Feito sem mexer nas telas: cada campo de data é preparado sozinho quando aparece (MutationObserver), respeitando min/max.

## v66 — Negativa + Follow-up
- A negativa guarda o destino no próprio registro (`detalhes`: `follow_semestral` ou `sem_interesse`) e aparece como **Negativa + Follow-up** ou **Negativa + Sem interesse** (antes aparecia sempre "Sem interesse").
- Negativa com follow-up vai para a coluna **Follow-up semestral** do quadro (antes caía em Sem interesse). Gatilho de correção também roda quando o destino muda.
- As 4 negativas já registradas (todas com follow-up marcado na ficha) foram ajustadas.

## v67 — Início do gestor (Matheus)
- Função **Gestor** (perfis.funcao = 'gestor', sem ser admin): menu Início, Indicadores, Oportunidades, Clientes, Relatórios e Agenda do time.
- Início do gestor: meta de demos do mês com barra, 4 números do mês contra o mês anterior, o time agora (SDR, vendedor, pós-vendas), funil do mês, demos dos próximos 7 dias (com "Matheus cobre"), "Precisa da sua atenção" (demos sem resultado, oportunidades paradas há +15 dias, clientes em risco, meta) e atalhos. Os números vêm do mesmo cálculo dos Indicadores.
- Banco: as políticas de leitura de fichas, registros, relatórios, negócios, contatos, tarefas e acumulado usam `eh_gestao()` (admin ou gestor). Escrever continua só para o dono.
- Gestor vê a equipe toda por padrão (Relatórios com seletor de pessoa), não recebe avisos de retorno dos outros.

## v68 — Pós-vendas guardado para depois
- A página Clientes saiu do menu da admin e do gestor (fica só para quem tiver a função Pós-vendas, que ainda não tem contas). Quem abrir #/clientes sem ser do pós-vendas volta para o Início.
- Início do gestor sem a parte do pós-vendas: o cartão "Carlos e Ivan" e o aviso de clientes em risco saíram; o 4º número virou **Propostas enviadas**; o atalho Clientes virou **Agenda do time**.
- O código do pós-vendas (início, clientes, visitas) continua no sistema para quando essa parte for repensada.

## v69 — Menu lateral
- A barra de cima virou um menu lateral com grupos: Geral (Início, Agenda), Prospecção (Mapeamento, Região, Listas, Concorrência), Carteira (Administradoras), Comercial (Vendas, Oportunidades), Análises (Relatórios, Indicadores). Embaixo: Equipe (só admin), o usuário (menu com Atualizar dados, versão e Sair) e "Recolher menu".
- Recolhido fica só com ícones (76px), com os contadores sobre os ícones e o nome ao passar o mouse; a escolha fica guardada (localStorage `mapa-menu-mini`).
- Em telas até 900px: barra fina em cima com ☰ e o menu abre como gaveta pela esquerda.
- Cada função vê só as próprias páginas (vendedor, gestor, pós-vendas), agrupadas do mesmo jeito.

## v70 — Oportunidades mais organizada, com a origem
- A página segue uma ordem: **1. Escolha a situação** (quatro quadros grandes com o número e o que cada situação quer dizer), **2. De onde veio** (Todas, Prospecção, Captação direta, com a busca ao lado) e **3. a lista**.
- Lista em colunas fixas: Administradora, Origem, Andamento (Demo › Contato › Resposta, verde quando a etapa já aconteceu) e Próximo passo (vermelho quando está atrasado: sem contato depois da demo, mais de 15 dias sem contato, ou hora de retomar).
- Ao clicar numa linha, os detalhes abrem **ao lado** (no celular, em tela cheia): origem, quem agendou e quem apresentou a demo, situação agora, contatos da administradora, o formulário de registrar contato e o histórico, como antes.
- **Origem automática pela função de quem agendou a primeira demo**, não pelo nome: SDR agendou = Prospecção; vendedor ou gestor = Captação direta. Se outra pessoa assumir como SDR, continua igual. Sem mudança no banco: lê `demos.agendada_por` e `perfis.funcao`. Hoje as 38 demos foram agendadas pela SDR, então tudo aparece como Prospecção.

## v71 — Propostas
- Página nova **Propostas** (menu Comercial): cola a mensagem do Matheus e o sistema descobre para qual administradora é (pelas fichas de Oportunidades), quais produtos entram e monta o PowerPoint no modelo da PRG. Só entra o que veio na mensagem: sem tarifa, sai o slide de tarifas (com uma só, ela vai para o meio); sem CheckPay, saem os 2 slides do CheckPay; sem app personalizado, sai a customização do Investimento. Item que o sistema não conhece entra marcado "item novo, confira"; linha que não entendeu aparece em amarelo.
- "Algo errado? Corrigir antes de baixar": administradora, sistema que usa hoje e observação da migração.
- O leitor da mensagem e a montagem do PowerPoint ficam em `propostas.js` (usa JSZip, carregado do jsDelivr).
- **Modelo:** fica no Storage do Supabase (espaço privado `propostas`, arquivo `modelo.pptx`). Só admin envia ou troca, pela própria página; antes de salvar, o sistema testa se o arquivo funciona como modelo.
- **Histórico:** cada proposta gerada fica na tabela `propostas` (mensagem, valores lidos, mensalidade, adesão, slides, quem gerou). "Baixar de novo" remonta com os mesmos valores.
- **Oportunidades:** o painel ao lado mostra a última proposta da administradora (Baixar, Nova versão) ou o botão "Criar proposta", que abre a página já com a administradora escolhida.
- PDF: por enquanto, abrir o PowerPoint e Salvar como PDF.

## v72 — Propostas: app personalizado some quando não vem
- No slide Investimento, a parte do app personalizado é achada pelo texto (Customização, Desenvolvimento, Aplicativo, App personalizado), não só por "Customização". Sem app na mensagem, o rótulo e o valor saem.
- Se sobrar algum "xxx" de exemplo do modelo na proposta, o sistema avisa em qual slide conferir.

## v73 — Propostas: excluir
- Em "Propostas geradas", botão **Excluir** (quem gerou a proposta ou a admin). Pede confirmação no próprio botão: o primeiro clique vira "Confirmar exclusão" por 4 segundos.
- Banco: a política de apagar da tabela `propostas` passou a ser "quem gerou ou admin".
- Reconhece administradoras com siglas com ponto (ex.: "C.A.C" na mensagem acha a ficha "C.A.C Administradora").

## v74 — Propostas: passo 2 da implementação conforme o sistema
- **Superlógica** (o único que convertemos): "Conversão de dados do sistema Superlógica;" + "(migração faseada; prédio a prédio);".
- **Outro sistema:** "Estudo de conversão de dados do sistema X;", sem a observação.
- **Sem sistema:** o passo 2 sai do slide; os outros três se espalham pela largura, renumerados 1, 2, 3, com as cores alternadas e as setas no lugar.
- A página mostra qual desses casos vai sair e avisa quando não sabe o sistema da administradora (preencher em "Corrigir"; escrever "Sem sistema" tira o passo).
- O campo "Observação da migração" só troca o texto padrão quando preenchido.

## v75 — Propostas por produto
- Escolha do produto no topo da página: **SCC Online, SCL Online, Aplicativo Personalizado, Omeupredio, WO (WorkOffice), SFP e eSocial** (a partir da v77, SFP e eSocial são um produto só). O sistema já marca o produto pela mensagem (ex.: "SCL Online:" na mensagem marca SCL); dá para trocar com um clique. Produto sem modelo aparece com "sem modelo".
- **Um modelo por produto** no Storage (`modelo-<tipo>.pptx`: scc, scl, app, omp, wo, sfp, esocial). O primeiro modelo do SCC, salvo antes como `modelo.pptx`, continua valendo.
- Para os outros produtos, o sistema coloca o nome da administradora na capa e os valores nos slides que tiver (Investimento, Mensalidade, Tarifas); avisa se sobrar "xxx". As regras do SCC (passo de conversão, slides do CheckPay) continuam.
- Nome do arquivo com o produto: "Proposta Comercial _ SCL Online - Administradora.pptx". Histórico e Oportunidades mostram o produto.
- Banco: coluna `propostas.tipo` (scc, scl, app, omp, wo, sfp, esocial).

## v76 — Regras de montar slides só no SCC Online
- Conversão da Superlógica (passo 2 da implementação), slides do CheckPay, slide de tarifas e tirar o app personalizado do Investimento valem **só para o modelo do SCC Online**. Nos outros produtos o modelo fica como está: entram o nome da administradora e os valores; nenhum slide sai.

## v77 — SFP e eSocial juntos
- SFP e eSocial viraram um produto só, "SFP e eSocial" (tipo `sfp`, modelo `modelo-sfp.pptx`). Mensagem que fala em SFP ou em eSocial marca esse produto.

## v78 — Propostas: nome certo e valores nos outros produtos
- O nome do produto ("SCL Online:", "WO", "SFP"...) no começo da mensagem não vira mais o nome da administradora. Uma linha solta só com um nome (ex.: "Auxiliadora") passa a ser a administradora.
- A administradora é procurada em todas as fichas, não só nas que viram demo.
- Nos modelos dos outros produtos (SCL etc.), o sistema preenche os "xxx": no Investimento, "3x de R$ xxx" e "Ou R$ … à vista" (se a mensagem trouxer só um valor, sai "R$ … à vista"); na Mensalidade, o primeiro "R$ xxx".

## v79 — Adesão: à vista e 3x com 10% de juros (regra fixa)
- O valor de adesão da mensagem é o **à vista**. O parcelado é calculado sozinho: à vista + 10% de juros, dividido em 3 parcelas iguais (arredondado em centavos). Ex.: R$ 1.900,00 → R$ 2.090,00 → **3x de R$ 696,67**.
- Na proposta: a caixa da adesão mostra "3x de R$ 696,67" e, embaixo, "Ou R$ 1.900,00 à vista." Vale para todos os produtos. Se o modelo do SCC não tiver a linha do à vista, o sistema cria embaixo do valor e desce a customização do app.
- Se o Matheus já mandar parcelado, vale o à vista da mensagem e o parcelado é recalculado pela regra. Isento (ex.: Black Friday) sai como veio, sem parcelado.
- A página mostra o cálculo antes de baixar.

## v80 — Propostas em duas páginas
- Abas logo abaixo do título: **Fazer proposta** (a página de antes) e **Propostas feitas** (com o número das suas).
- **Propostas feitas:** quatro números no topo (propostas no mês, nos últimos 7 dias, administradoras, total de mensalidades propostas no mês); filtros Minhas / Do time, por produto (só os que têm proposta) e busca pelo nome; cards separados por mês.
- **Card:** faixa na cor do produto com o produto, a administradora, a data e a cidade; mensalidade em destaque; adesão à vista e parcelado; adicionais em etiquetas; quem gerou; "versão X de Y" (mesma administradora e mesmo produto). Botões **Baixar**, **Nova versão** (volta para Fazer proposta com a mensagem e a administradora daquela proposta, para mudar os valores) e lixeira (quem gerou ou admin; pede confirmação).
- Depois de baixar em Fazer proposta aparece "Proposta pronta" com o atalho **Ver nas propostas feitas**. A tabela "Propostas geradas" do fim da página saiu (virou a página de cards).

## v81 — Propostas separadas pela origem do cliente
- Em Propostas feitas, o filtro "Minhas / Do time" virou **Todas · Prospecção · Captação direta**. Os números do topo seguem o filtro; cada card mostra a origem.
- Origem automática pela ficha, igual a Oportunidades: primeira demo agendada por vendedor ou gestor = Captação direta; por outra função (SDR) = Prospecção; sem ficha ou sem demo = Captação direta. Em Fazer proposta aparece "De onde veio o cliente" com a origem achada e o botão para trocar antes de baixar.
- Banco: coluna `propostas.origem` (prospeccao, direta). As propostas já feitas receberam a origem pela ficha.

## v82 — Indicadores: propostas pela página Propostas
- "Propostas enviadas" (cartão, rosca, eficiência e funil) deixou de vir do funil importado do Agendor. Agora conta as propostas feitas na página Propostas, **uma por administradora** (versões novas não contam de novo; a data é a da primeira).
- Situação de cada uma: contrato registrado ou "Fecharam" em Oportunidades = **Virou contrato**; "Negaram" = **Recusada**; o resto = **Em aberto**.
- Proposta de administradora sem ficha conta no total e aparece na lista ao clicar, com "sem ficha no sistema"; fica fora do funil (que só considera quem teve demo).

## v83 — Fazer proposta com layout novo
- Abas no canto direito do título. Página em duas colunas: à esquerda os passos **1. Qual produto?** e **2. Informações da proposta**; à direita o cartão **Sua proposta**, que se monta enquanto você cola (fica parado na tela ao rolar).
- **Produtos em cards:** ícone com a sigla na cor do produto, nome, "Modelo pronto" ou "Sem modelo" e quantas propostas já foram feitas; o escolhido fica todo na cor do produto, com visto. O modelo (enviar ou trocar) fica embaixo dos cards.
- **Cartão Sua proposta:** produto, administradora, cidade e sistema, selo de reconhecida; mensalidade em destaque com a regra de unidades; adesão à vista e em 3x com 10%; adicionais com valores; slides que saem e como fica a implementação (SCC); versão; origem; botão Baixar PowerPoint. Antes de colar, mostra "Esperando as informações".
- Avisos (administradora não reconhecida, sistema desconhecido, linhas não entendidas, item novo) ficam embaixo da caixa.
- Textos sem nome de pessoa: "Cole aqui as informações da proposta", com um exemplo do formato.

## v84 — Menu lateral não volta mais para o começo
- O topo (menu lateral) é redesenhado junto com a tela ao trocar de página e quando chegam dados (contador da Agenda, Oportunidades). Antes disso, `guardarMenu()` guarda a rolagem do menu e qual item tinha o foco; depois, `devolverMenu()` devolve os dois. Vale no `render()` e no `renderDados()` (este só quando o pedaço "topo" foi trocado).
- Ao trocar de página (clique, F5 ou Voltar do navegador), se a página aberta estiver fora da área visível do menu, o menu rola só o necessário para mostrá-la. Num redesenho da mesma tela o menu fica onde a pessoa deixou.
- Quem navega pelo teclado continua com o foco no item do menu depois de trocar de página.

## v85 — Logo maior e Início mais equilibrado
- Logo do menu maior e com mais respiro (66 px aberto, 58 px recolhido).
- Menu recolhido: contador acima de 99 aparece como "99+"; a dica (passando o mouse ou navegando pelo teclado) mostra o nome e o número todo ("Agenda · 349").
- Corrige o contorno azul de foco que aparecia no item do menu depois de clicar com o mouse (v84): o foco só é devolvido quando a pessoa estava usando o teclado.
- Início: cabeçalho mais baixo e botão "Começar a prospectar / Continuar em…" menor, sem disputar com a saudação; os cartões cabem na primeira tela em 1366×768.
- Brecha da concorrência: sem a borda vermelha em volta; faixa à esquerda amarela para "Brecha aberta" (notícia) e vermelha, com fundo levemente rosado, só para "Brecha agora" (portal fora do ar).
- Cartões com o mesmo respiro e números na mesma família de tamanhos. Os cartões se reorganizam pelo espaço (container query em `main.main-inicio`): 3 por linha, 2 (o último ocupa a linha toda) ou 1 no celular, sem espremer nem vazar para o lado.

## v86 — Resumo da agenda do dia e botões nos avisos
- **Resumo do dia** (notificação do navegador): na primeira vez que a pessoa abre o sistema no dia, com os avisos ligados, chega "Sua agenda de hoje: X retornos e Y demos" com até 3 linhas (retornos atrasados, próximo compromisso, demo do dia). Uma vez por dia por pessoa (`mapa-resumo-<id>` no navegador); dia sem nada marcado não gera aviso. Botões: Ver agenda / Fechar. Gestor não recebe (igual aos avisos de 5 minutos).
- **Aviso de 5 minutos**: ganhou os botões "Abrir ficha" e "Adiar 10 min" e fica na tela até a pessoa agir. Adiar guarda em `mapa-adiados` e avisa de novo como "Lembrete · …" (descarta se passou mais de 1 hora).
- `sw.js` trata os botões: com o sistema aberto manda a ação para a aba; com o sistema fechado abre a ficha (`?abrir=`) ou a agenda (`#/agenda`).
- Os avisos só chegam com o sistema aberto em alguma aba (pode estar minimizado). Para chegar com tudo fechado seria preciso Web Push pelo servidor.

## v87 — Próximo contato separado do registro do contato
- Na tela de registrar contato, **Registrar contato** (o que já aconteceu, conta no relatório) e **Próximo contato** (quando ligar de novo, não conta no relatório) viraram dois blocos, cada um com o próprio botão. O Próximo contato fica no topo da coluna da direita (no celular, logo abaixo do registro).
- O bloco mostra o retorno já marcado (ou atrasado, em vermelho), atalhos (amanhã, 2 dias, 1 e 2 semanas em dias úteis), dia, hora e lembrete. Botões: **Agendar/Remarcar retorno** (`modo=retorno`) e **Tirar retorno** (`modo=tirar`): só atualizam `fichas.retorno_em`/`retorno_nota`, sem criar registro; o formulário continua aberto e o que foi digitado no contato não se perde (só o bloco é redesenhado por `blocoProximo()`).
- "Salvar contato" continua salvando o retorno junto se ele foi mudado e não agendado; o retorno que vencia hoje continua saindo da agenda ao salvar um contato; Negativa → Follow-up semestral continua marcando o retorno de 6 meses.

## v88 — "Hoje" no Próximo contato e no calendário
- Bloco Próximo contato: atalho **Hoje**. Calendário (seletor de data): **Hoje** junto dos atalhos (saiu do rodapé, onde era só um link).
- Retorno para hoje: se a hora está vazia ou já passou, o sistema sugere o próximo horário cheio ou meia hora, com 30 minutos de folga (`horaDeHoje()`), tanto pelo atalho quanto escolhendo hoje no calendário. Agendar para um horário de hoje que já passou avisa e não salva.

## v89 — Ficha (gaveta grande) ocupa toda a área ao lado do menu
- Antes a gaveta grande tinha 96% da largura da janela, presa à direita, e a sobra cortava o menu lateral (escurecido e sem funcionar). Agora, no computador, ela começa onde o menu termina (`left: var(--lat)`), com o menu aberto ou recolhido. Vale para todas as gavetas grandes (ficha, Mapeamento, Agenda, Relatórios, Indicadores, Vendas, pós-vendas).
- O menu fica nítido e clicável com a gaveta aberta: clicar num item do menu fecha as gavetas (`fecharGavetas()`) e troca de página. No celular nada muda.

## v90 — Botão Fechar igual em todas as telas
- Um estilo só para o "Fechar ✕" de todas as gavetas e painéis (o da ficha): 36 px de altura, fundo branco, borda, 13 px. Antes, na tela de registrar contato e no cadastro, o botão era espremido pelo layout (ficava com 15 px de altura). Na gaveta grande ele fica a 16 px do topo e 18 px da direita, como na ficha, e continua visível ao rolar.

## v91 — Várias pessoas no cadastro (responsáveis, sócios, donos)
- No Cadastro, "Quem atende" ganhou a lista **Responsáveis, sócios e donos**: várias pessoas por administradora, cada uma com nome, papel, telefone/WhatsApp e e-mail, "+ Adicionar pessoa" e ✕ para tirar. Usa a tabela `contatos` (a mesma da aba Contatos da ficha), sem coluna nova.
- A pessoa com ★ é a principal e vira `fichas.responsavel` / `numero_responsavel` (o que aparece nos resumos, na agenda e nos avisos). O responsável antigo (campo único) aparece como a primeira pessoa e entra em `contatos` na primeira vez que a lista for salva.
- Sócios da Receita (tabela `socios`, pelo CNPJ básico) aparecem como sugestão: um clique e entram na lista.
- A lista só é gravada quando a pessoa mexe nela (agendar retorno ou registrar contato não mexem em `contatos`). Tirar alguém apaga o contato (regra do banco: só o dono do contato apaga). O que foi digitado na lista sobrevive a redesenhos da tela.
- Celular: gaveta grande ocupa a tela toda (sem a faixa à esquerda).

## v92 — Papel das pessoas em lista fechada
- O papel de cada pessoa (Cadastro → Responsáveis, sócios e donos) virou uma lista que mostra sempre todas as opções (Sócio, Sócio-administrador, Dono, Proprietário, Responsável, Gerente, Síndico, Financeiro, Administrativo). "Outro…" troca a lista por um campo para escrever. Antes era uma sugestão do navegador, que só mostrava as opções parecidas com o que já estava escrito.

## v93 — Propostas: cliente certo para cada produto
- O campo do cliente muda com o produto: **Administradora** (SCC Online, Omeupredio, App, SFP), **Imobiliária** (SCL Online) e **Construtora** (WO). O subtítulo do passo 2 acompanha.
- "Sistema que usa hoje" e "Observação da migração" só aparecem no SCC Online (os outros produtos não pedem).
- `propostas.js` reconhece "Nome da imobiliária: X", "Nome da administradora: X", "Construtora: X", "Cliente: X" etc. como o nome do cliente (antes virava "Item novo").
- Sem produto escrito na mensagem, "Imobiliária: X" (ou "Nome da imobiliária: X") marca SCL Online e "Construtora: X" marca WO.
- A busca da ficha usa só o nome escrito na mensagem (quando tem) e ignora palavras genéricas como "grupo", "construtora", "imóveis" (antes "Grupo F. Moura" casava com "Grupo Gemaq").

## v94 — Propostas: só liga a uma ficha quando o nome bate de verdade
- Com o nome do cliente escrito na mensagem, `prAcharAdm(nome, true)` só liga a uma ficha se as palavras dos dois nomes baterem dos dois lados (ignorando palavras genéricas). Antes bastava metade: "Grupo F. Moura" virava "Moura Moro Administração de Condomínios".
- "Algo errado? Corrigir antes de baixar" fica sempre aberto: o nome do cliente aparece sempre para conferir.

## v95 — Propostas: tipo de cliente (Administradora, Imobiliária, Construtora, Pessoa física)
- Em "Corrigir antes de baixar", o **Tipo de cliente** é escolhido sozinho e pode ser trocado: pela mensagem ("Imobiliária:", "Construtora:", "Administradora:", "Pessoa física"/"CPF") ou, sem isso, pelo produto (SCL = imobiliária, WO = construtora, o resto = administradora). O campo do nome acompanha; em Pessoa física vira "Nome da pessoa" e não procura ficha.
- A escolha feita à mão fica até a mensagem ser apagada. O tipo vai junto na proposta salva (`dados.tipoCliente`) e volta em "Nova versão".
- `propostas.js`: "Pessoa física: X" e "Nome completo: X" viram o nome; "CPF:" e "CNPJ:" são guardados e não viram item da proposta.

## v96 — SCC Online: sem sistema informado, sai o passo 2 da implementação
- "Sistema que usa hoje" em branco agora vale como "não usa sistema": o passo 2 (conversão de dados) sai do slide Procedimento de Implementação e os outros três se espalham (1, 2, 3). Com sistema informado continua igual: Superlógica = "Conversão de dados do sistema Superlógica" + migração faseada; outro = "Estudo de conversão de dados do sistema X". Saiu o aviso "Não sei qual sistema…".

## v97 — Propostas mais limpa
- Saíram os exemplos dentro da caixa da mensagem ("Lares:", "SCC Online:"…) e os textos de exemplo dos campos de correção (sistema, observação da migração, nome da pessoa).

## v98 — Nova página: Termos de Adesão
- Mesma ideia de Propostas: **1. Qual produto?** (os 6 produtos, cada um com o seu modelo de termo em Word no Storage, espaço `propostas`, arquivo `termo-<produto>.docx`; a administração envia/troca na própria página) e **2. Informações do cliente** (cola a mensagem; opcional: arrasta o cartão CNPJ em PDF).
- `termos.js` (window.Termos): `lerMensagem()` entende endereço completo (logradouro, número, bairro, cidade/UF, CEP), proprietário/responsável e CPF, telefone, e-mail, testemunhas (nome, CPF, e-mail), adesão (parcelas, valor, 1º vencimento) e mensalidade (valor e "a partir de dezembro" ou data). `calcular()` faz as parcelas mês a mês e a mensalidade no mesmo dia. `lerCartaoCnpj()` lê o texto do PDF da Receita (pdf.js carregado na hora, do jsDelivr). `preencherTermo()` preenche o Word pelo NOME de cada campo (serve modelo em branco ou um termo já preenchido: o que estava embaixo é trocado), inclusive a tabela de valores (módulos, adesão com vencimentos e total, mensalidade).
- Camadas: base da Receita pelo CNPJ (`empresas`, depois BrasilAPI) < mensagem < cartão CNPJ < correção à mão. A proposta do cliente (mesmo nome) dá os **módulos contratados**. Campos vazios ficam em amarelo e o cartão da direita mostra o que falta.
- Cada termo baixado fica na tabela nova `termos` (RLS igual à de propostas) e aparece em **Termos feitos** (baixar de novo, nova versão, excluir com dois cliques).

## v99 — Donos e sócios na ficha; papéis sem repetição
- Ficha → Dados: **Donos e sócios** mostra todas as pessoas da ficha com papel de dono, sócio, administrador, diretor ou presidente (os donos primeiro). Atualiza quando os contatos da ficha chegam.
- Papéis: "Dono (sócio-administrador)", "Sócio", "Responsável", "Gerente", "Síndico", "Financeiro", "Administrativo", "Outro…". Os antigos "Dono", "Proprietário" e "Sócio-administrador" aparecem como "Dono (sócio-administrador)".
- Dados (30/11/2026, direto no banco): 839 fichas do Agendor completadas com a Receita pela ação `gravar` da função `buscar-administradoras` (+ `sistema` para site/WhatsApp/sistema); 1.562 sócios cadastrados como contatos em 846 fichas (observação "Da Receita Federal (sócio no CNPJ)"; sócios menores de idade ficaram de fora); `fichas.responsavel` preenchido em 513 fichas que não tinham responsável e têm um único sócio-administrador.

## v100 — Responsáveis e donos num campo só
- Ficha → Dados: o campo "Responsável" e o "Donos e sócios" viraram um só, **Responsáveis e donos**: o responsável principal primeiro (★, destacado), depois todos com papel de dono, sócio, responsável, administrador, diretor ou presidente, com o nome completo (o da Receita costuma trazer o nome da administradora).


## v109 (01/12/2026)
- Entradas suaves (`animarEntrada` no fim do `render()`, Web Animations, sem mexer no HTML): a gaveta desliza ao abrir; a ficha monta as partes em sequência (~0,3 s) só quando abre uma administradora (cliques dentro dela e voltar do Registrar contato não repetem); cada página (menos o Início, que tem a sua) tem uma entrada leve na primeira vez do dia (`localStorage mc-entrada-<página>`). Tudo clicável desde o início; com "reduzir movimento" ligado no computador, não anima.

## v108 (01/12/2026)
- Retornos vencidos há mais de 7 dias (`DIAS_ANTIGO`) viram "antigos": saem da contagem de atrasados (bolinha da Agenda, faixa amarela, Início, Agenda e resumo do dia) e ficam na seção **Antigos para revisar** do lado direito da Agenda, em cinza. Nada é apagado. No Início, link "+ N retornos antigos para revisar" abre a Agenda nessa seção.

## v107 (01/12/2026)
- Ficha da administradora em duas linhas: **Como falar | Dados** lado a lado em cima; **Histórico | Tarefas, Negócios e Contatos** embaixo. Acaba a pilha de três quadros na esquerda com a direita vazia. No celular continua uma coluna só.
- O Fechar da ficha rola junto com a página (não fica mais flutuando por cima do Histórico).

## v106 (01/12/2026)
- Ficha, quadro Dados: mostra também o número de **Condomínios** (antes de Unidades). Os dois só aparecem se tiverem sido preenchidos.

## v105 (01/12/2026)
- Registrar contato (e Agendar demo / Enviar apresentação) mostra só o contato: o Próximo contato, o resumo do Cadastro e os Últimos contatos saem dessa aba (ficam em Retorno e Cadastro).
- Novo botão **Salvar e marcar retorno**: salva o contato e abre direto a aba Retorno da mesma administradora.
- "Apagar ficha" aparece só na aba Cadastro.

## v104 (01/12/2026)
- Registrar contato com visual novo (sem mudar o funcionamento): resultados com a cor de cada um (Sem contato cinza, Contato realizado verde, Demo agendada azul, Demo realizada roxo, Negativa vermelho), canal em botões juntos, anotação maior, envio da apresentação numa faixa embaixo da anotação e botão Salvar maior.
- Topo da tela de registro: "Ficha da administradora" e "Fechar" na mesma linha, simétricos (o Fechar não fica mais por cima da etapa).
- "Nenhum retorno marcado" some no Registrar contato (o retorno ali é opcional).

## v103 (01/12/2026)
- Ficha: o Próximo passo agora tem botões diretos: **Registrar contato**, **Marcar retorno**, **Agendar demo**, **Enviar apresentação** e **Editar cadastro**.
- A tela de registro virou abas (Registrar contato · Retorno · Agendar demo · Enviar apresentação · Cadastro), cada uma com o próprio Salvar. Trocar de aba não apaga nada (é só mostrar/esconder, sem redesenhar).
- Salvar o cadastro ou o retorno com um contato começado salva só aquela parte e mantém o contato na tela. Sem contato começado, volta para a ficha.
- No Registrar contato o retorno continua junto (opcional) e é salvo com o contato; o botão próprio de retorno fica só na aba Retorno.
- Agendar demo já marca "Demo agendada"; a data da demo não fica mais limitada a hoje (o limite vale só para "Demo realizada").

## v102 (01/12/2026)
- Ficha: botão **Fechar** alinhado ao **Voltar** (mesma altura, mesma distância da borda, mesmo formato e mesmo hover).

## v101 (01/12/2026)
- Histórico da ficha: cada registro agora tem **Editar** ao lado de **Apagar**. Abre o próprio cartão em modo de edição para corrigir a anotação e a data (não aceita data futura). Salvar grava em `registros` (`texto`, `data`) e redesenha a ficha; Cancelar volta sem mudar nada. Quem só tem leitura não vê nenhum dos dois botões.

## Raio-X (v110, ajuste v111)
- Aba **Raio-X** no menu (Prospecção): digita o nome da administradora e a cidade/UF (ou o CNPJ), cola o print do Google ou joga uma lista (uma por linha, "Nome - Cidade/UF"). O sistema mostra quem é o dono (sócios na Receita, sócio-administrador primeiro), CNPJ, telefones com Ligar/WhatsApp, e-mail, endereço e o sistema que usa, com "Cadastrar e abrir ficha".
- Busca: primeiro no banco (view `mapa`: pelo CNPJ, pelo telefone do print ou pelo nome na cidade); se não achar, lista a cidade na fonte pública (`buscar-administradoras`, acao "listar", até 8 chamadas) e grava as parecidas (acao "gravar"), que entram no mapeamento. O telefone do print confirma a empresa certa. Nomes parecidos demais viram uma lista para escolher.
- Semelhança de nome (`rxNota`): conta as palavras que diferenciam (tira "administração", "condomínios", "ltda" etc.).
- Print: lido no navegador com Tesseract.js (português), carregado só na hora; a imagem não sai do computador. Lê nome, telefone, endereço e cidade do cartão do Google.
- Entrada: `raiox.js` (campo magnético adaptado do "CTA Campo Magnético", Upward Creative Academy, nas cores do sistema). Os traços apontam para o botão "Procurar agora" e depois para a caixa de busca. Três títulos se revezam a cada 5,2 s. Depois da primeira busca o palco encolhe.
- `rxPintar()` troca só a caixa e o resultado (o campo continua rodando) e atualiza o pedaço "tela" guardado.
- Últimas consultas ficam só no navegador (`localStorage` "rx-recentes").
- v111: classes do quadro "Sistema que usa" com prefixo rx-s- (a classe .aviso do sistema deixava o quadro centralizado).

## Guia do SDR (v112)
- Aba **Guia do SDR** no menu (Prospecção; também para pós-vendas e gestor): perguntas e respostas em bolhas (`bolhas.js` + `bolhas.css`, adaptados do "FAQ Bolhas Flutuantes", Upward Creative Academy, nas cores do sistema). Bolha maior = `peso` 3 ("Essencial").
- Conteúdo só no banco, na tabela `guia_itens` (categoria, pergunta, curta, resposta, peso, tags, ordem). O material é interno: não vai para este repositório, que é público. RLS: o time liberado lê; gestão (admin ou Gestor) cria, edita e apaga ("Nova pergunta" e "Editar" no painel da bolha e na lista).
- Resposta em texto simples: linha em branco separa parágrafos, "- " vira lista, "1. " vira lista numerada.
- A busca do topo procura em todos os assuntos e mostra a lista com o assunto de cada resposta.
- v113: o topo do Guia muda de uma para duas colunas pela largura da área do conteúdo (container query), e não da tela inteira.
- v114: busca do Guia ignora pontuação e palavras vazias ("o que é", "como") e ordena por relevância (pergunta vale mais que resposta).

## Agenda: placas, "Já falei" e recompensa (v115)
- No painel do dia (lado direito da Agenda), cada retorno é uma placa de alumínio escovado clara (adaptada do botão metálico "V9 Overdrive"): hover acende linhas ciano, laser e parafusos. Nos retornos que já passaram do horário (ou de dias anteriores) o laser corre sozinho e aparece "Atrasado há…". Bolinhas azuis sobem no fundo do cartão de hoje (adaptado do "Aura Electric").
- Botão verde **Já falei** em cada placa: abre a ficha direto no registro de contato (`S.ag.jaFalei`). O contato é gravado pelo fluxo normal, então conta nos relatórios e move o retorno.
- `recompensa()`: ao salvar um contato de uma ficha cujo retorno vencia hoje (ou antes) e o retorno mudou, bolinhas sobem pela tela e um cartão diz quantos faltam ("Mais um feito!" / "Agenda de hoje zerada!", com bolinhas verdes). Se veio do "Já falei", volta para a Agenda.

## Administradoras nova (v116)
- Topo: busca grande e botões de etapa coloridos no estilo "texto que sobe" (template Upward), agrupados pelo funil SCC: Mapeamento, Indisponível, Contato, Follow-up, Demo, Proposta (etapas 7 a 11 juntas), Fechado e Sem negócio. Clicar de novo na etapa escolhida volta para Todas. O resumo "Hoje" saiu da página (continua no Início e em Relatórios).
- Lista em cartões coloridos pela etapa, com 4 vistas ("o que eu faço agora"): Ligar hoje (retornos atrasados até 7 dias e de hoje; os antigos levam para a Agenda), Focar (as quentes, com o motivo), Apresentação (pediram e não receberam / ainda não receberam / já receberam) e Todas. "Ver as N sem interesse" abre a lista de Sem interesse.
- Resumo da administradora ao lado da lista (some em telas até 1000 px, onde o cartão abre a ficha completa): próximos passos (demo, retorno, apresentação, retomar), termômetro, histórico (8 últimos) e contato/empresa. Os botões Registrar contato, Marcar retorno, Agendar demo e Enviar apresentação abrem o registro de sempre na gaveta; "Abrir ficha completa" abre a ficha de sempre.
- Termômetro (quente 65+, morno 40 a 64, frio abaixo de 40): começa em 40 e soma/tira pontos por palavras-chave nas anotações (registros, observações e nota do retorno), resultados (demo agendada/realizada, negativa, pediu retorno, sem abertura), tentativas seguidas sem contato, etapa do funil e tempo sem contato. "Ver por quê" mostra cada motivo com o trecho da anotação. "Discorda?" grava `fichas.temperatura` (quente, morno, frio; vazio = automático). Regras em `AX_REGRAS` no app.js.
- Apresentação recebida = algum registro com `envio` (Apresentação enviada por WhatsApp/e-mail). "Pediu e não recebeu" = anotação com pedido de apresentação/material e nenhum envio.
- Banco: coluna nova `fichas.temperatura` (migração `fichas_temperatura_manual`).

## Ficha com todos os dados (v117)
- Quadro Dados da ficha mostra tudo o que o cadastro tem: cidade, sistema usado, CNPJ, condomínios, unidades, responsável, número do responsável, melhor horário, atendente, telefones, WhatsApp, e-mail, funcionamento, demonstração (data e formato), contrato fechado em, na carteira desde e informações adicionais (cada item só aparece quando está preenchido).
- Resumo ao lado da lista (Contato e empresa) ganhou número do responsável e informações adicionais.

## Retorno separado das ações na ficha (v118)
- No topo da ficha, o retorno fica num cartão só dele (dia, hora e lembrete), com **Editar retorno** (abre o Retorno já preenchido) e **Tirar retorno** (pede confirmação no segundo clique). Sem retorno: "Nenhum retorno marcado" + Marcar retorno. Fica vermelho quando está atrasado.
- Os botões de ação ficam no cartão "Registrar ou fazer": Registrar contato, Agendar demo, Enviar apresentação e Editar cadastro.
- Demo futura aparece num cartão roxo próprio acima do retorno.

## Marcar retorno de volta nos botões (v119)
- O cartão "Registrar ou fazer" voltou a ter Marcar retorno (junto de Registrar contato, Agendar demo, Enviar apresentação e Editar cadastro). O cartão do retorno continua com Editar retorno e Tirar retorno.

## Retorno com ícones (v120)
- No cartão do retorno, os botões Editar e Tirar viraram dois ícones pequenos no canto (lápis e lixeira, com o nome ao passar o mouse). A lixeira pede confirmação: no primeiro clique fica vermelha com "Tirar?", no segundo tira o retorno.

## Por dentro da Adm (v121)
- Página nova no menu (Prospecção, logo abaixo do Guia do SDR; também para pós-vendas e gestão): o prédio de uma administradora em 3D, aberto andar por andar pela rolagem, como um elevador. Cada andar é um departamento (Atendimento, Cobrança, Financeiro, Contabilidade, Departamento Pessoal, Jurídico, Gestão de condomínios, Diretoria e Comercial).
- A ficha ao lado mostra o que o setor faz, o dia a dia, onde dói, quem atende a ligação, como o SCC Online ajuda (diferenciais reais do Guia do SDR, com etiqueta: no SCC Online, no app Omeupredio, solução PRG, do grupo PRG, vendido à parte), a pergunta para a ligação e as palavras do setor. No fim, as 8 perguntas que abrem a conversa.
- Fica em `por-dentro.html` (página independente, aberta dentro do sistema). Para mudar textos: objetos `D` (setores) e `SCC` (diferenciais por setor) no script do arquivo. Adaptado do template "Celular Explodido em Camadas" (Upward).

## Por dentro da Adm no espaço do sistema (v122)
- Dentro do sistema a página tem menos largura (menu lateral e zoom do Windows) e entrava no modo celular. Agora o modo celular só vale abaixo de 700 px; acima disso fica sempre a ficha ao lado, o prédio e o elevador, com o prédio ajustando o tamanho ao espaço.

## Systemar reconhecido pelo site (v123)
- O sistema agora reconhece o **Systemar** (SGC Online, da Systemar Informática) pelo link da área do cliente no site da administradora: qualquer link para `sgconline.com.br` (ex.: `app.sgconline.com.br/login/novo?cliente=...`) marca a empresa como Systemar. Caso real: HR Condomínios (Balneário Camboriú/SC).
- Systemar saiu da lista "anotados nas ligações" e entrou na lista de softwares detectados. "SGC Online", "sgconline" e "Systemar Informática" viram o nome oficial "Systemar" (na tela e no banco).
- Banco: as empresas cujo site não tinha link de sistema conhecido voltaram para a fila de verificação, para pegar quem usa Systemar.
- Atenção: o Gestor Condo compra anúncio no Google para a busca "SGC Online"; não é o mesmo sistema.

## Bancos da integração e Systemar no Guia (v124)
- Por dentro da Adm (Cobrança): a integração bancária agora diz que funciona com todos os bancos tradicionais e com as cooperativas Sicredi e Sicoob, sem trocar de banco.
- Guia do SDR (só banco de dados, tabela `guia_itens`): bolha nova "Com quais bancos a integração bancária funciona?" (Diferenciais), bolha nova "Systemar (SGC Online)" (Concorrentes) e atualizações em "Qual é o nosso maior diferencial?", "Superlógica" (integração só com a Conta Superlógica, antigo PJBank) e "Nosso banco já funciona bem".

## Como ganhar do sistema, na ficha (v125)
- No fim da ficha da administradora (depois de Como falar, Dados, Histórico e Tarefas), aparece o cantinho "Como ganhar do [sistema]" quando o sistema da ficha tem argumentos cadastrados. Hoje: Systemar.
- Tem a pergunta de abertura, cartões com "Fale assim" (frase pronta para a ligação) e selo Forte/Médio. "Ver mais" abre o detalhe na largura toda, no mesmo lugar, com a pergunta para fazer. Embaixo: "Eles também têm (não use como diferencial)" e "Pergunte antes de afirmar".
- "Recolher" esconde o cantinho em todas as fichas e fica lembrado no navegador.
- Conteúdo: objeto `ATAQUE` no `app.js` (uma chave por nome oficial do sistema). Para outro concorrente, acrescente uma chave com `abre`, `args`, `tambem`, `confirmar` e `guia`.

## Ficha: Google em 1º no Como falar e sem o quadro de Tarefas (v126)
- O quadro de Tarefas, Negócios e Contatos saiu da ficha; o Histórico ocupa a largura toda. Negócios continuam em Vendas e tarefas na Agenda.
- Como falar: primeiro o telefone do Google Meu Negócio (selo "1ª opção", com o nome e o endereço como estão no Google e o botão "não é essa"), depois "Outros números" (ficha) e por último o "Cadastro do CNPJ" (pode ser da contabilidade).
- O número vem da função `telefone-google` (Places API New: busca só o ID, que é grátis, e depois o detalhe com telefone, que entra na cota grátis mensal do Google) e fica guardado na tabela `google_fones` (uma busca por ficha). Precisa do segredo `GOOGLE_PLACES_KEY` no Supabase; sem ele, a linha do Google simplesmente não aparece.

## Guia de estudo do concorrente e link na ficha (v127)
- No cantinho "Como ganhar do [sistema]", o botão "Estudar tudo sobre [sistema] no Guia do SDR →" fecha a ficha, abre o Guia em Concorrentes e abre a bolha do sistema (campo `pergunta` no objeto `ATAQUE`).
- O Guia aceita títulos dentro da resposta: uma linha começando com "## " vira título de seção. Bolhas com títulos abrem num painel maior (760 px, até 78% da altura da tela).
- Bolha "Systemar (SGC Online)" virou guia de estudo completo.
- Cantinho da Systemar corrigido: eles têm app com a marca da administradora, IA que lê documentos para o contas a pagar e CRM de cobrança no app (CheckPay, App em tempo real e Cobrança passaram a "Médio").

## Almah Condos no cantinho e card "O que fica onde" (v128)
- Cantinho "Como ganhar do Almah Condos" (objeto `ATAQUE["Almah Condos"]`), com o botão para a bolha "Almah Condos: o que preciso saber?" no Guia, que virou guia de estudo completo.
- Novo card "O que fica onde no [sistema]" logo depois do "Abra com", com a pergunta "Descubra na ligação" (campo `onde` no `ATAQUE`). Systemar e Almah já têm.

## Superlógica no cantinho e correções (v129)
- Cantinho "Como ganhar da Superlógica" (objeto `ATAQUE["Superlógica"]`): suporte, automação no banco do condomínio, migração sem medo, estabilidade e proximidade; card "O que fica onde" e botão para a bolha "Superlógica: o que preciso saber?" no Guia (guia de estudo completo).
- Correções: a Superlógica homologa bancos e cooperativas (a automação completa é que só existe na Conta Superlógica); a folha é o SFP, sistema da PRG integrado ao SCC (não "vem dentro" do SCC).

## v130
- Card do banco da Superlógica: o Tenha na mão explica em linguagem simples o leva e traz de arquivos entre o sistema e o banco, e o Ver mais traz o passo a passo (homologação, remessa, retorno).

## v131
- O botão ← Voltar fica preso no topo da tela quando a página rola (ao ir da ficha para o Guia, ele não some mais).
- O card com "Tenha na mão" ocupa a linha inteira, com o Tenha na mão e o Fale assim lado a lado, para os outros cards não ficarem esticados.

## v132
- Superlógica: card "Perto de verdade" (Forte), no lugar de "Sob medida e perto", com relatos do Reclame Aqui sobre gerente que muda, atendente virtual, time jogando para o outro e pedido de ajuste negado. Card do banco ganhou o caso do Sicoob. Guia do SDR com a seção Proximidade.

## v133
- Group Software (Condomínio21): "Como ganhar da Group Software" na ficha (O que fica onde, 4 cards: Um sistema só na nuvem, Tudo conversando, Suporte que sabe resolver, Perto de verdade). O cantinho aceita um nome curto (nomeCurto) para o título. Card de suporte da Group em primeiro, com canais, horários e falhas no Tenha na mão (aceita várias linhas).

## v134
- Seu Condomínio: "Como ganhar do Seu Condomínio" na ficha (Fiscal e DP no mesmo sistema com Tenha na mão, Banco do condomínio, App com a marca de vocês, Feito para a administradora). Guia do SDR com a bolha "Seu Condomínio: o que preciso saber?", com as dores de quem usa.

## v135
- Alterdata (Immobile): "Como ganhar da Alterdata" na ficha (Suporte que entende de condomínio e Na nuvem de verdade, os dois com Tenha na mão; App completo; Feito só para condomínio). Guia do SDR com a bolha "Alterdata (Immobile): o que preciso saber?".

## v136
- BRCondomínio: "Como ganhar do BRCondomínio" na ficha (Fiscal e DP com Tenha na mão; Banco do condomínio sem intermediário; Automação da rotina; Atendimento que resolve). Guia do SDR com a bolha "BRCondomínio: o que preciso saber?". Novo quadro "Preço e contrato deles" logo abaixo do "Abra com" (BRCondomínio: sem adesão e sem fidelidade; Alterdata, Group, Superlógica e Almah com o que se sabe).

## v137
- Icondev (SIN+): "Como ganhar do Icondev (SIN+)" na ficha, com Preço e contrato deles (a partir de R$ 279,90, por módulos, 12 dias grátis) e 4 cards. O card "Tudo incluído" lista o que é pago à parte e traz a tabela de limites dos planos (campo tab nos cards). Guia do SDR com a bolha "Icondev (SIN+): o que preciso saber?".

## v138
- uCondo: "Como ganhar da uCondo" na ficha (Preço e contrato deles, Fiscal e DP com Tenha na mão, Banco do condomínio, Feito para a administradora, Atendimento com gente), com falas diretas na dor. Guia do SDR com a bolha "uCondo: o que preciso saber?".

## v139
- Condominizar: "Como ganhar do Condominizar" na ficha (fusão com a Winker em destaque no novo quadro vermelho "Atenção", campo alerta). Guia do SDR com a bolha "Condominizar: o que preciso saber?".

## v140
- Data Digitus (Datadigitos): "Como ganhar da Data Digitus" na ficha, com alerta (sistema instalado, Windows XP/7, folha sem eSocial), Preço e contrato e 3 cards. Guia do SDR com a bolha.

## v141
- Syndkos (SCI): "Como ganhar do Syndkos" na ficha. Guia do SDR com a bolha.

## v142
- ap.controle (ApControle): "Como ganhar do ap.controle" na ficha. Guia do SDR com a bolha. Fecha a lista de concorrentes com ficha.


## v143
- Nova página **Na ligação** (Prospecção): roteiro do alô à demo em 5 passos, ganchos por situação, perguntas que acham a dor, diferenciais em linguagem de dono, objeções, o que não fazer e o que registrar.

## v144 — Termos de Adesão: o termo abre por cima para revisar
- Ao **colar** as informações, o termo abre por cima da página com a cara do documento (cabeçalho, dados do cliente, quem assina, tabela de valores). Tudo é editável ali: campos, testemunhas (+ / ✕) e cada linha da tabela de valores (texto e valor, + Linha, ✕). **Salvar e baixar Word** grava em Termos feitos e baixa o .docx; a página volta limpa para o próximo. Esc ou Voltar fecha sem perder nada; "Revisar e salvar o termo" reabre.
- Lado esquerdo do termo: o que falta (amarelo), o que foi ajustado (ex.: ano que já passou) e as linhas da mensagem que não foram encaixadas.
- `termos.js`: lê mensagem sem rótulos (nome da empresa na 1ª linha/negrito, endereço corrido com CEP "29.060-445", pessoas em blocos com CPF/celular/e-mail soltos: 1º bloco = responsável, seguintes = testemunhas), "WhatsApp: R$ 350,00" vira valor (não celular), várias mensalidades (período "janeiro a março/26", "a partir de abril/26", por unidade e "até 1.000 unidades"), CheckPay, WhatsApp, app personalizado (parcelas, mensalidade e nota "Importante"), fidelidade e outros valores. `montarLinhas()` monta a tabela; `preencherTermo()` refaz a tabela de valores do modelo inteira a partir de `d.linhas`.
- Regras: razão social = nome da empresa que veio (o do responsável só se a empresa for registrada no nome dele); adesão nunca some (sem valor = "Isenta"); Proposta Nº = ano atual; módulos do SCC = SCC Online, Emissão de NFSe, Integração Bancária, Boleto por e-mail e EFD Reinf, com "APP Omeupredio Personalizado" só quando o app personalizado foi contratado; testemunhas só as que vierem; data com ano já passado (mais de 2 meses) vai para o ano seguinte com aviso.
- Termos salvos guardam `dados.linhas` (+ `linhasEd`, `nTest`); termos antigos continuam baixando (mensalidade única e módulos salvos).

## v145 — Termos feitos: Ver e Editar
- Cartão do termo no padrão das propostas (faixa na cor do produto, mensalidade, adesão, responsável, quem fez) com **Ver**, **Editar**, Baixar (ícone) e excluir.
- **Ver** abre o termo salvo por cima, só para ler (Baixar Word e Editar no topo). **Editar** abre com tudo como foi salvo (campos, quem assina, linhas da tabela); **Salvar alterações e baixar** grava por cima do mesmo termo; **Salvar como novo** cria outro.
- Correção: os e-mails não entravam no Word quando o modelo tinha a célula só com "Responsável:" / "Testemunha:" (sem e-mail de exemplo). Agora a célula é achada por esses rótulos.

## v146 — E-mails no Word com a célula vazia no modelo
- Se a célula dos e-mails do modelo não tem texto nenhum, ela é achada por ficar na mesma linha do "Telefone" sem nome de campo.

## v147 — E-mails com a mesma cara dos nomes
- Os e-mails do termo usam a letra e o espaçamento das linhas de nome do "Contato" (antes pegavam o estilo do rótulo do modelo: negrito e colados).

## v148 — Adesão à vista ou parcelada; textos do SCL
- Entende "4x de 300 reais", "R$ 1.200,00" + "parcelado em 4x" em outra linha, "à vista", "todo dia 10" e "começa (a cobrar) em fevereiro": monta as datas das parcelas (10/02, 10/03…). Linha de pagamento sem dizer de quê vale para a adesão (ou para a mensalidade, se veio logo depois dela). Valores escritos "300 reais" também valem.
- Texto: parcelado "(4 vezes de R$ 300,00 sendo os vencimentos nos dias …)"; à vista "(à vista, com vencimento em 10/02/2027)".
- SCL Online: módulos "SCL Online, Emissão de NFSe e Integração Bancária", "Mensalidade da cessão de direito de uso a partir de …" antes de "Valor de adesão + Treinamento (…)", como no modelo do SCL.

## v149 — Termos de Integração Bancária, Bureau e DirectBank
- Produtos novos só de termo (não têm proposta): **Integração Bancária** (IB, `termo-ib.docx`), **Bureau** (BUR, `termo-bureau.docx`) e **DirectBank** (DB, `termo-directbank.docx`). Não são marcados sozinhos pela mensagem (esses nomes aparecem nos termos do SCC): a pessoa escolhe o produto, e a escolha fica ao colar.
- `Termos.cfgProduto()`: título, módulos, textos de adesão/mensalidade e ordem de cada modelo. Integração Bancária: sem Proposta/Consultor, "Valor de adesão (Pagamento em 3 parcelas de R$ … sendo os vencimentos nos dias …)." e "Mensalidade cessão de direito de uso workoffice. Módulo contratado: … Gerar cobrança mensal a partir de …" (módulo pela linha "Módulo:" da mensagem). Bureau: "Bureau de impressão (Valor por Folha impressa)." + as duas Obs. DirectBank: tarifas de Liquidação Normal e Baixa Simples. Bureau e DirectBank ficam exatamente como o modelo (sem adesão, textos fixos, bancos Sicredi, Bradesco ou Itaú); só os valores vêm da mensagem.
- `preencherTermo()`: modelo sem a linha "Módulos contratados" usa a última tabela de duas colunas sem nome de campo como tabela de valores.

## v150 — WO flexível e serviços avulsos
- WO (WorkOffice) se monta pelo que veio: "Módulos: …" da mensagem viram "Módulos contratados: …"; "Mensalidade da cessão de direito de uso dos módulos acima mencionados a partir de …" (sem módulos: sem "dos módulos acima mencionados"); "Valor de adesão (Pagamento à vista, sendo o vencimento no dia …)." ou "(Pagamento em N parcelas de R$ …, sendo os vencimentos nos dias …)." A adesão só entra se veio ou se há mensalidade/módulos (aí "Isenta"); termo só de serviço avulso não tem adesão.
- Serviço avulso (qualquer produto): linha com descrição e valor ("Alteração de layout de e-mail de cobrança: R$ 2.500,00 em 3x todo dia 10 começando em agosto", ou o pagamento na linha de baixo) vira "Alteração de layout de e-mail de cobrança. (Gerar cobrança de R$ 833,33 nos dias 10/08/2027, 10/09/2027 e 10/10/2027)" com o total. "Treinamento" sozinho não é mais lido como adesão.

## v151 — "Como ganhar" com olhar rápido (Systemar)
- Concorrente com `rapido` no ATAQUE mostra, logo depois do "Abra com": **separado lá × junto no SCC** (vermelho/verde) e **falha deles → nossa solução** (uma linha cada; "confirme" marca o que é preciso perguntar antes de afirmar). Preço e contrato, o que fica onde, os cartões e os rodapés ficam em **Ver argumentos completos**. Feito para o Systemar; os outros concorrentes continuam como antes até ganharem o `rapido`.

## v152 — Administradoras vira a carteira
- Topo vivo (criado uma vez e só remontado a cada desenho, para o WebGL não recomeçar): curvas de nível em azul-noite e ciano (adaptado do "Fundo Mapa Topográfico") e um condomínio 3D em Three.js 0.170 (torres com janelas que acendem, árvores, pino de mapa), com administradoras, condomínios, sistemas e ligações de hoje. As animações param fora da tela, com a aba escondida e com "reduzir movimento".
- Cartões com holofote (adaptado do "Cards com Holofote"): Retorno atrasado, Sem contato há +30 dias, Sem apresentação e Quentes; clique liga/desliga o filtro.
- Filtros que se combinam (sistema, estado, etapa, mais: nunca contatada, sem interesse), tabela ordenável (nome, cidade, sistema, condomínios, etapa, último contato, retorno), marcar várias (agendar retorno em lote nas suas; ligar só para estas) e fila de ligação (abre a ficha em Registrar contato, com Próxima/Anterior/Sair da fila).
- Saíram as vistas Ligar hoje / Focar / Apresentação e o resumo lateral (a Agenda e o Início já cobrem). As funções antigas (axPainel, linhasFichas, axVistasHtml) ficaram no código sem uso.

## v153 — Carteira mais limpa, com o condomínio 3D solto
- Sem números em destaque (saíram os números do topo, os cartões de atenção e o funil com porcentagens): os filtros ficam em menus (Sistema, Estado, Etapa, Situação), com busca e contagem só quando abertos, e os filtros ligados viram etiquetas com ✕.
- Condomínio 3D sem moldura, preso à janela atrás do conteúdo (`.cxm`, só na carteira): fica ao lado do título (âncora `#cx-mundo-ancora`), balança, gira com a rolagem, nuvens em volta, janelas que acendem, pino girando; clique nele = pulo com uma volta. Para fora da carteira, com a aba escondida e com "reduzir movimento".
- O fundo de curvas de nível (cxTopo) ficou no código, desligado.
- Tabela sem rolagem para o lado (cidade e responsável embaixo do nome, filete na cor da etapa); revisão UI/UX: ícones de traço no lugar de emojis, um botão principal (Começar a ligar), toque maior para marcar.

- v154: Raio-X em tela cheia (fundo azul e campo magnético ocupam toda a área ao lado do menu; Últimas consultas por cima).
- v155: Raio-X cabe inteiro em telas baixas (título e círculo encolhem pela altura; palco desconta o aviso de retornos).
- v156: mapa da Região novo (base vetorial OpenFreeMap com reserva no OSM, pinos com contorno, balão escuro, legenda, raio escrito, zoom pela roda só depois de clicar).
- v157: lista de resultados da Região aparece inteira (não fica mais presa em 560px).

## Agenda da equipe (v159)
- A página **Agenda** ganhou duas abas: **Minha agenda** e **Equipe**. A agenda de SDR (retornos, ligações, atrasados, "Começar ligações") continua igual em Minha agenda; os compromissos da própria SDR aparecem também no calendário dela (em roxo), sem mudar as contagens.
- **Equipe**: Dia (colunas por pessoa, hora a hora, espaços em branco = livre), Semana (uma linha por pessoa) e Mês. Cada pessoa com uma cor; botões para mostrar/esconder pessoas; números de hoje, da semana, realizados, urgentes em aberto e sem "como foi". Atualiza sozinha a cada minuto com a página aberta. Gestor abre direto em Equipe.
- **Minha agenda** do vendedor, pós-vendas e gestor: "Falta contar como foi" no topo e os próximos dias (compromissos, demonstrações que ele apresenta e retornos das fichas dele).
- Tabela `compromissos` (dono da agenda `usuario_id`, `criado_por`, início/fim, `tipos` com mais de um tipo, administradora ou assunto, endereço, observação, `urgente` = pedido do Matheus, `status` realizada/remarcada/cancelada, `nota`, `remarcado_para`). Remarcar cria o compromisso novo e liga o antigo a ele.
- Tabela `compromisso_tipos`: lista do time; qualquer um cria um tipo novo pelo formulário.
- Permissões (no banco): todos do time leem; cada um cria e muda só a própria agenda; quem tem a função **Gestor** (`gestor_agenda()`) cria e muda a de todos. A admin (Lua) não muda a agenda dos outros.
- Demonstrações não passam por `compromissos`: continuam vindo de `agenda_vendedor()` e caem na linha de quem apresenta. A SDR marca demo para o vendedor pela ficha (como sempre) ou pela Agenda: "+ Novo compromisso" → "Na agenda de: Leonardo" mostra os horários ocupados dele e abre a aba Agendar demo da ficha já com o dia e a hora. O resultado da demo é registrado por quem apresenta (ou o gestor) com o mesmo painel do Início do vendedor (`resultado_demo`).
- Espaço da **ata** reservado no compromisso e na demo (Gravar reunião / Ver ata desativados até a etapa 3).
- SQL: `sql/2026-12-07_agenda_equipe.sql` (na pasta do projeto). A prévia v158 (roteiro de visitas na Região) continua em `previa/`, fora desta versão.

## Agenda da equipe: produto e demonstração de qualquer produto (v160)
- Todo compromisso pode ter **Produto ou serviço** (`compromissos.produtos`, mais de um): SCC Online, SCL Online, SFP Win e Workoffice primeiro, depois os outros produtos ativos da tabela `produtos`. Aparece em roxo na agenda, na lista e no detalhe, para o Matheus ver de qual produto é cada visita, treinamento ou demo. Novo tipo **Demonstração**.
- Demo que a SDR marca para o vendedor pela Agenda: escolhe o produto. Com **SCC Online** continua indo para a ficha (conta nos relatórios e nos indicadores, como sempre); sem SCC Online entra direto na agenda do vendedor como compromisso "Demonstração" (com ou sem ficha). Banco: `pode_marcar_demo_para()` deixa a SDR criar só esse tipo na agenda de quem é Vendedor; mudar continua só com o dono ou o Gestor.
- SQL: `sql/2026-12-07_agenda_produtos.sql`.

## Gravação da reunião e ata (v161)
- No compromisso (e na demonstração) da agenda: **Gravar reunião** pergunta antes se o cliente foi avisado (LGPD) e grava pelo microfone do celular ou do computador. O áudio vai em partes de 5 minutos para o bucket privado `reunioes` (cada parte já é transcrita assim que sobe), a tela fica acesa enquanto grava (Wake Lock) e uma barra fixa mostra o tempo em qualquer página. Se a tela bloquear e a gravação parar, o que foi gravado fica salvo e dá para **Continuar gravando** ou **Encerrar**.
- **Enviar um áudio** (até 24 MB) para quando a reunião foi gravada em outro app.
- Ao encerrar, a função `ata-reuniao` transcreve o que faltar (OpenAI `gpt-4o-transcribe`) e escreve a ata (Claude, modelo em `ATA_MODELO`, padrão `claude-sonnet-5-5`): resumo, participantes, sistema que usam hoje, assuntos, pedidos, problemas, próximos passos (o quê, quem, prazo) e clima da negociação. Fica em `atas` (`ata` jsonb + `texto` pronto para WhatsApp).
- **Ver ata**: botões WhatsApp (abre o WhatsApp com a ata para escolher o contato), E-mail, Copiar e Baixar PDF (A4), e a transcrição completa. Compromisso com ata mostra a etiqueta "Ata" na agenda.
- Quem grava (ou o Gestor) gera/tenta de novo; todo o time lê. O áudio é apagado depois de 30 dias (fica a ata e a transcrição).
- Chaves (segredos do Supabase, Edge Functions → Secrets): `OPENAI_API_KEY` e `ANTHROPIC_API_KEY`. Sem elas o áudio fica guardado e a ata é gerada depois pelo botão **Gerar ata**.
- SQL: `sql/2026-12-07_atas.sql`. Função: `funcoes/ata-reuniao/index.ts` (na pasta do projeto).

## Relatório de campo (v162)
- Em **Relatórios**, quem tem a função **Vendedor** ou **Pós-vendas** vê o relatório diário, semanal e mensal montado sozinho com a agenda: atendimentos realizados, administradoras atendidas, demonstrações, remarcados, cancelados e atas; contagem por tipo e por produto; a lista dos atendimentos com o "como foi" e o resumo da ata (botão Ver ata); os pedidos urgentes do Matheus; os próximos passos combinados nas atas; e a agenda dos 7 dias seguintes. Observações por período (as mesmas da SDR) e **Baixar PDF** no layout A4 dos relatórios.
- Pós-vendas ganhou o item Relatórios no menu. O Gestor (e a admin) escolhe a pessoa em **De quem** (`garantirPessoas` agora carrega a equipe também para o Gestor); para a SDR e "Equipe toda" o relatório continua o de ligações.

## v163 — Indicadores: aba Conversão
- Nova aba **Conversão** em Indicadores (só gestão): quantas ligações viram 1 demonstração e quantas demonstrações viram 1 contrato, no acumulado da equipe.
- Funil (ligações → administradoras → demos → contratos), cartões de proporção com pontos, simulador da meta de **demos no mês** (padrão: a meta de 6 demos realizadas) e gráfico de demos por mês com a linha da meta.
- Ligações = acumulado_base (tentativas antes de registrar) + contatos registrados depois dela. Não existe meta de contratos; o número de contratos no simulador é só previsão.

## v164 — Meu dia do pós-vendas e relatórios de campo novos
- **Meu dia** (menu do Carlos e do Ivan): botão "Registrar atendimento" com cliente da carteira (ou nome livre), como foi (presencial, ligação, WhatsApp, acesso remoto, e-mail), assuntos, o que foi feito, se ficou resolvido, como o cliente está (atualiza a carteira), oportunidade de venda e tempo (opcional). Mostra o que ficou em aberto (botão Resolvido), o que já fez hoje (Editar/Apagar) e a agenda do dia (Registrar já marca o compromisso como realizado).
- Tabela nova `atendimentos` (sql/2026-12-07_atendimentos.sql): todos leem; cada um registra e muda os seus; o Gestor muda todos. O último contato da carteira passa a contar os atendimentos.
- **Relatórios** do vendedor e do pós-vendas refeitos para o Matheus: frase-resumo e 4 números comparados com o período anterior, quadro "Precisa da sua atenção" (insatisfeitos, atendimentos em aberto, pedidos urgentes, demos sem "como foi", propostas paradas), gráficos e detalhe. Botão para mandar o resumo no WhatsApp.
- **PDF**: página 1 é o resumo de um minuto; o detalhe começa na página 2 (blocos com `quebra: true`).
- **Conversão v2**: o funil conta administradoras (cada uma uma vez): tentei contatar → falei → demos → contratos. Quadro novo "Contatos do mês" (fora do funil) com ligações de administradora nova, follow-ups e mensagens, mês a mês, calculado no banco pela função `conversao_dados()` (Agendor + registros do sistema). Simulador da meta de demos em administradoras por mês.
- Equipe: o botão de aprovar mostra a função da pessoa ("Aprovar como Gestor").

## v165 — Conversão por pessoa
- Seletor "De quem" na aba Conversão: Comercial (todos), cada SDR e cada vendedor (Carlos e Ivan, do pós-vendas, não entram).
- SDR: as administradoras e contatos dela, as demos que agendou e os contratos que saíram delas. Vendedor: os contatos dele, as demos que apresentou (inclusive as que ele mesmo agendou) e os contratos dessas administradoras. No Comercial, cada demo e contrato conta uma vez.
- Função `conversao_dados(p_quem uuid)` no banco (migração "conversao_dados_por_pessoa"); contatos do Agendor ficam com o responsável de lá; o Matheus (gestor) fica de fora.

## v166 — Como ganhar da Condomob
- Cartão "Como ganhar da Condomob" na ficha (mesmo modelo dos outros concorrentes): aviso de que a Condomob agora é a Superlógica (CNPJ incorporado em dez/2025; na proposta entra "estudo de conversão"), tabela falha deles × nossa solução, preço e contrato, o que fica onde e seis argumentos (queda de novembro/2026, suporte, Condomob agora é Superlógica, fiscal e DP, banco do condomínio, rotina no automático e receita para a adm).
- Apelidos novos que viram "CondoMob": Condomob Financeiro, Condomob Social e Condomob Condomínios.

## v167 — Mapear o estado inteiro à vista
- Botão "Mapear o estado inteiro" ao lado do Mapear (antes só existia escondido dentro do seletor de cidade). No primeiro clique ele carrega as cidades do IBGE e mostra quantas faltam e quanto tempo leva; no segundo, começa (as cidades com mais empresas primeiro).
- Se digitarem no campo "todas", "todo", "estado", "estado de Goiás", "Goiás todo" ou parecido, o sistema não procura uma cidade com esse nome: aciona o estado inteiro e pede a confirmação.

## v168 — Administradoras: aba "Prospecções novas"
- Administradoras ganhou duas abas: "Minha carteira" (como antes) e "Prospecções novas".
- Em Prospecções novas: escreve o estado (ou clica na sigla dos estados já mapeados) e o sistema puxa todas as empresas ativas mapeadas dele, separadas por cidade.
- Visor do estado: "Você já falou com X de Y administradoras", barra colorida, já tentei contato, nunca tentei, viraram demo e cidades começadas.
- Cartões de cidade com quantidade, com quantas já falou e barrinha de progresso; ordena por mais empresas, menos trabalhadas ou A a Z; busca de cidade.
- Clicou na cidade: lista com a cor de cada administradora (cinza nunca tentei, amarelo tentei e não falei, verde já falei, roxo demo/contrato, vermelho sem interesse), o último acontecimento, filtros por cor, busca e os botões Abrir ficha e Primeiro contato/Registrar contato.
- A cor sai sozinha das fichas e dos registros de contato, casados pelo CNPJ (ficha sem CNPJ não entra na conta).

## v169 — Donos nas Prospecções novas
- Cada administradora da lista mostra os donos (sócios da Receita): sócio-administrador, administrador, presidente e diretor primeiro; até 2 nomes e "+N". Sócio menor de idade e cotas em tesouraria ficam de fora.
- Os sócios da cidade aberta são buscados sozinhos; a busca da lista também acha pelo nome do dono.

## v170 — Donos da Receita na ficha
- "Responsáveis e donos" (quadro Dados) passa a trazer também os sócios do cadastro da Receita, pelo CNPJ da ficha, marcados "· Receita", sem repetir quem já está nos contatos. Ordem: responsável principal (★), dono/sócio-administrador, administrador/presidente/diretor, sócio. Sócio menor e cotas em tesouraria ficam de fora.
- "Como falar" ganhou no topo a dica "Peça por: Nome Sobrenome (cargo)", com a primeira pessoa dessa lista.
- Vale para todas as fichas com CNPJ, inclusive as antigas; os sócios são buscados ao abrir a ficha.

## v171 — Propostas entendem a condição da adesão
- A adesão é lida com ou sem "R$" ("Adesão: 1.500,00" vira R$ 1.500,00, com 3x de R$ 550,00 e à vista).
- O que vem junto com o valor vira a condição da proposta ("50% de desconto para fechamento em dezembro"); recados para quem monta ("precisa constar isso", "favor destacar") ficam de fora.
- Com "X% de desconto", o sistema calcula o valor cheio: "De R$ 3.000,00 por R$ 1.500,00".
- No slide de Investimento, a condição entra numa linha própria em destaque (azul claro, negrito), embaixo do à vista; o resumo da tela também mostra a condição.
- Nome da administradora: "Adm" e parecidos não identificam ninguém, e com o nome escrito na mensagem toda palavra que identifica tem de estar no nome da ficha ("Dama Adm" não casa mais com "ADM Administradora de Condomínios Eireli").

## v172 — Propostas: revisar antes de oficializar
- O botão virou "Montar e revisar": abre por cima da tela a proposta inteira, slide por slide (visualização com pptx-preview, carregada do jsDelivr, com as fontes do modelo), e ao lado os campos editáveis: nome, adesão à vista, condição em destaque, valor cheio (De/por), mensalidade e regra de unidades, tarifas, customização do app e adicionais (editar, tirar, adicionar).
- Cada mudança refaz o documento em menos de um segundo.
- "Oficializar e salvar": grava o PowerPoint direto na pasta escolhida (Chrome/Edge; a pasta é escolhida na primeira vez e fica guardada no navegador; arquivo repetido ganha "(2)") e registra em Propostas feitas, com os dados revisados. Fora do Chrome/Edge, baixa para Downloads.
- "Fechar sem salvar": nada fica salvo.
- O PDF continua manual: abrir no PowerPoint e Arquivo › Exportar › PDF.

## v173 — Prospecções novas: visor clicável
- No visor do estado, "Já falei", "Tentei, não falei", "Demo" e "Sem interesse" (legenda) e os cartões "já tentei contato" e "viraram demo" são clicáveis: a lista mostra só essas administradoras, de todas as cidades juntas, com a cidade em etiqueta, donos, último contato e botões; as mais recentes primeiro; busca por nome, cidade ou dono.
- "X de Y cidades começadas" mostra só as cidades já começadas.
- Volta com "✕ Voltar para [cidade]", clicando de novo no mesmo número ou escolhendo uma cidade. "Nunca tentei" não clica (é quase a lista toda).

## v174 — Ficha: Pesquisar no Google e Copiar nome
- Embaixo do nome da administradora, dois botões: "Pesquisar no Google" (abre o Google numa aba nova já pesquisando "Nome - Cidade - UF") e "Copiar nome" (copia "Nome - Cidade - UF"; o botão mostra "Copiado!").

## v175 — PDF do relatório com espaço bem usado
- Ligações do Dia viraram cartões na largura toda: nome da administradora em destaque, cidade · contato novo/follow-up · canal embaixo, resultado numa etiqueta à direita e a anotação inteira abaixo.
- Faixa colorida por resultado (verde contato realizado, amarelo sem contato, vermelho negativa, azul demo/contrato) e resumo "X contatos realizados · Y sem contato".
- Os 6 números de resultado ficam numa linha só (diário, semanal e mensal); capa do diário mais baixa.

## v176 — PDF dos relatórios com a cara do site
- Fonte Poppins (a mesma do sistema) em todo o PDF, com os azuis do sistema.
- Capa como a tela: cartão branco, "Relatório Diário", data completa grande em negrito, dia da semana embaixo, "PRG Software · Grupo WorkOffice".
- Faixa em degradê no topo das páginas; números e cartões arredondados com sombra leve; faixa colorida por resultado mantida.

## v177 — Oportunidades: ficha da negociação
- Clicar numa administradora abre uma ficha larga por cima da lista (no lugar do painel estreito ao lado). A lista agora ocupa a largura toda.
- Topo colorido pela situação (azul em negociação, dourado retomar depois, cinza negaram, verde fecharam) com nome, cidade, sistema, condomínios e o próximo passo em destaque (vermelho pulsando quando já passou a hora).
- Faixa de contatos em botões coloridos: ligar, WhatsApp e e-mail, com o responsável.
- Esquerda: Registrar contato (canal em chips coloridos, caixa grande pautada, "Como ficou?" em 4 quadros coloridos, +1/+3/+6 meses para o retomar) e o Histórico da negociação em linha do tempo (cor por função de quem registrou, filtro Todos / Só os meus / Do time, demonstração no fim).
- Direita: Resumo (dias desde a demo, contatos depois, dias sem contato, vermelho com mais de 15), **Anotações fixas**, Quem participou e Proposta.
- Anotações fixas: colunas novas `oportunidades.nota`, `nota_por`, `nota_em` (e `lista_oportunidades()` devolve as três). Salvam com "Salvar anotação", não viram contato.
- "‹ Anterior / Próxima ›" seguem a ordem da lista aberta; Esc, "Fechar" ou clique fora fecham.
- O que se digita fica num rascunho por administradora (`S.op.rasc`): trocar "Como ficou?", o filtro, Anterior/Próxima ou os dados chegando não apagam o texto. A rolagem e o cursor voltam para o mesmo lugar.

## v178 — Oportunidades: "Retomar depois" em rosa framboesa
- O amarelo/dourado de "Retomar depois" virou rosa framboesa em tudo: quadro e bolinha da situação, etiqueta "Para depois" da lista, chip, quadro "Deixou para depois" e topo da ficha. Azul, cinza e verde continuam iguais.

## v179 — Oportunidades em cartões
- Botão **Cartões / Lista** acima da lista (fica lembrado no navegador; abre em Cartões). A página abre em "Todas as demonstrações".
- Cartões: todas as demos empilhadas da primeira para a última (dia e hora de `demos.demo_em` da demo realizada), com "Demo nº", situação em etiqueta, "Demonstração realizada: 26 de fevereiro às 14:00", sistema, condomínios, responsável, cidade e o próximo passo embaixo.
- Faixa da esquerda e holofote na cor da situação (azul, rosa, cinza, verde). O holofote é adaptado de "Cards com Holofote" (Upward Creative Academy): a luz e a borda acendem onde o mouse passa, também nos cartões vizinhos; sem a luz andando sozinha.
- Os quadros de situação filtram; clicar de novo no mesmo quadro (ou em "Ver todas as situações") volta para todas. Origem e busca continuam valendo.
- Clicar num cartão abre a ficha da negociação; Anterior/Próxima seguem a ordem dos cartões.

## v180 — Quadro "Todas" em Oportunidades
- Um quinto quadro, "Todas", antes dos quadros de situação: mostra as demonstrações juntas (37), da primeira (fevereiro) para a última. Clicar num quadro de situação filtra; "Todas" volta para todas.

## v181 — Letreiro de quem já viu a demo
- Faixa branca entre o título e os quadros com os nomes das administradoras que já viram a demonstração, na ordem das demos, em duas linhas rodando cada uma para um lado.
- Ícone na cor da situação antes de cada nome: círculo (em negociação), estrela (retomar depois), quadrado (negou), mais (fechou).
- Para com o mouse em cima; clicar num nome abre a ficha. O atraso da animação vem do relógio, então ela não volta ao começo quando a tela é redesenhada. Sem movimento para quem pediu menos animação no sistema.

## v182 — Contador "Sem contato há" na ficha da negociação
- O Resumo (dias desde a demo, contatos depois, dias sem contato) virou só o contador "Sem contato há": Dias : Horas : Min : Seg com os números rolando a cada troca (adaptado do "Contador Regressivo", Upward Creative Academy, contando para cima).
- Começa na hora em que o último contato foi salvo (`oportunidade_contatos.criado_em`), se foi salvo no mesmo dia do contato; senão, no começo do dia do contato. Sem contato depois da demo: "Sem contato desde a demo", a partir de `demos.demo_em` (ou do começo do dia da demo).
- Verde até 15 dias, vermelho claro depois. Embaixo: último contato e quem fez. Não aparece em quem fechou contrato.
- Um só relógio (`opRelogio`) atualiza a ficha aberta a cada segundo e para quando ela fecha.

## v183 — Retornos marcados em Oportunidades
- Colunas novas `oportunidades.retorno_em` (timestamptz), `retorno_nota`, `retorno_por`; `lista_oportunidades()` devolve as três.
- Página: quadro "Retornos marcados" entre o letreiro e os quadros de situação. À esquerda, painel azul com o dia de hoje e as contagens (atrasados, hoje, próximos dias); à direita, os próximos 7 dias (bolinhas na cor da situação) e, se houver, "Atrasados" primeiro. Clicar num dia mostra os retornos dele (até 4; "+N" abre a lista). Clicar num retorno abre a ficha.
- Cartões ganham a etiqueta "Retorno hoje · 10:00" quando o retorno é hoje ou está atrasado.
- Ficha: bloco "Marcar retorno" abaixo do contador (atalhos Amanhã 10h, Em 3 dias, Próxima semana; dia, hora e lembrete). Marcado, mostra o retorno com "Feito, registrar contato" (tira o retorno e leva para a caixa de contato), "Remarcar" e "Tirar". Não aparece em quem fechou contrato.
- Os retornos ficam só em Oportunidades (não entram na página Agenda).

## v184 — Contatos editáveis na ficha da negociação
- Na faixa de contatos da ficha (Oportunidades): "+ Adicionar contato" aceita colar ou digitar telefone ou e-mail (um ou vários, separados por vírgula, "/" ou ";"). O sistema reconhece enquanto digita: celular (ganha WhatsApp), fixo ou e-mail, e avisa número sem DDD, DDD que não existe, celular sem o 9, número repetido e e-mail incompleto (o botão só libera sem erro). A ficha guarda um e-mail só: um novo troca o atual.
- Responsável: clique no nome para trocar (Enter salva, Esc cancela).
- Tirar: passe o mouse e clique no ×; pede confirmação. Tira o número de telefones, nº do responsável e WhatsApp.
- Todo celular (11 dígitos com 9) ganha o botão de WhatsApp, mesmo salvo como telefone comum.
- Salva na ficha da administradora pela função `salvar_contatos_oportunidade` (security definer): qualquer pessoa liberada do time, só administradoras com demonstração realizada, só os campos de contato. Administradoras busca de novo depois.

## v185 — Cadência WhatsApp na ficha
- Quadro novo na ficha (logo depois da faixa de etapas): os 3 contatos por WhatsApp pedidos pelo comercial, um por semana. 1º: PDF da apresentação + texto das automações; 2º: imagem do fluxo financeiro e CheckPay; 3º: imagem da Pasta Interativa. Textos no objeto `CW` do `app.js`.
- "Falando com" (nome e WhatsApp da pessoa): sugere o Responsável e o WhatsApp da ficha (ou celular do responsável, ou WhatsApp do site); o lápis troca e salva.
- Cada contato: botão WhatsApp (wa.me com o número salvo), Copiar mensagem (com o nome), Ver a mensagem e "Fiz o Xº contato". Cartões com holofote e contador até o próximo contato (adaptados de "Cards com Holofote" e "Contador Regressivo", Upward Creative Academy).
- "Fiz o contato" grava um registro `conversou` por WhatsApp (conta como follow-up), com `detalhes` `cadencia_N` (e `envio` WhatsApp no 1º). Se já houver um contato contado da ficha no mesmo dia, junta a esse registro em vez de criar outro. Marca o próximo no retorno da ficha: 7 dias depois, às 9h, pulando sábado, domingo e feriados (nacionais, SP e Santos, com Carnaval e Corpus Christi), nota "Cadência WhatsApp: Nº contato". "Desfazer" volta o último.
- Para sozinha com demo agendada/realizada, negativa (sem interesse ou follow-up semestral) ou contrato: gatilho `registro_para_cadencia` marca `parada_em/parada_motivo` e tira o lembrete da cadência que vence em até 15 dias. O quadro mostra em que contato parou. Concluída ou parada por sem interesse/follow-up: "Recomeçar a cadência".
- Banco: tabela `cadencia_wpp` (uma linha por ficha; RLS como `fichas`), migrações `cadencia_whatsapp`, `cadencia_whatsapp_so_lembrete_proximo` e `registros_detalhes_cadencia` (libera `cadencia_1..3` na lista de detalhes do registro).

## v186 — Excluir administradora
- No fim de "Editar cadastro" (ficha), bloco **Excluir administradora**. O "Apagar ficha" antigo, no rodapé do painel, saiu.
- "Excluir" busca `resumo_exclusao_ficha(id)` e mostra o que vai junto (registros, compromissos). Se houver demonstração, proposta, termo, contrato ou negociação em Oportunidades, aparece um aviso em vermelho dizendo que as demos saem da contagem. "Confirmar exclusão" chama `excluir_ficha(id)`.
- `excluir_ficha` (security definer; dono da ficha ou admin) apaga atas das demos/compromissos, atendimentos, notas de concorrência, termos, propostas e compromissos da ficha e depois a ficha (registros, demos, negócios, contatos, tarefas, oportunidades, cadência etc. vão em cascata). Com CNPJ, grava em `removidos` para não voltar no mapeamento.
- Depois de excluir, o app tira a adm das listas e busca de novo Vendas, Oportunidades, Propostas, Termos e a agenda da equipe.
- SQL: `sql/2026-12-14_excluir_administradora.sql` (migração `excluir_administradora`).
- **Ligações do dia (tela):** a tabela virou cartões no estilo do PDF: resumo "X contatos realizados · Y sem contato", faixa na cor do resultado, nome em destaque, cidade · contato novo/follow-up/sem contato · canal (e dia e pessoa quando for semana/mês ou todos), etiqueta do resultado com Editar à direita e a anotação inteira embaixo. Vale também para "Ver todos os registros" da semana e do mês. O PDF não mudou.

## v187 — Ficha da administradora com a cara da ficha de Oportunidades
- Topo colorido pela etapa (azul Mapeamento, petróleo Contato/Follow-up, roxo Demonstração, verde Contrato, cinza Sem interesse), com nome, cidade, sistema, condomínios, Pesquisar no Google, Copiar nome, Voltar/Fechar e o cartão branco de **Próximo passo** (vermelho pulsando com retorno atrasado; "Marcar agora" quando não há retorno).
- Faixa branca com o responsável (lápis abre Editar cadastro) e botões coloridos de telefone, WhatsApp e e-mail.
- Jornada do funil em bolinhas na cor da etapa, números em blocos coloridos e o seletor "Etapa no funil SCC" na mesma linha.
- Esquerda: Registrar ou fazer (Registrar contato em destaque + 4 botões com ícone), Cadência WhatsApp e Histórico. Direita (fica parada enquanto rola): contador **Sem contato há** (o mesmo relógio das Oportunidades; vermelho com mais de 15 dias), Retorno e **Anotações fixas**.
- Embaixo, lado a lado: Como falar e Dados (Dados em 3 colunas). No fim, "Como ganhar da [concorrente]".
- Anotações fixas: colunas novas `fichas.nota_fixa`, `nota_fixa_por`, `nota_fixa_em` (sql/2026-12-15_fichas_anotacoes_fixas.sql). Buscadas quando a ficha abre; se a coluna ainda não existir, o quadro fica só leitura e o resto da ficha segue normal.
- "Dias de conversa" e "dias sem contato" passam a contar só contatos (a anotação do mapeamento não conta mais).

## v188 — Telas que abrem da ficha com a cara nova
- Registrar contato, Retorno, Agendar demo, Enviar apresentação e Cadastro: topo colorido que muda com a aba (azul, âmbar, roxo, verde, petróleo), abas com ícone encaixadas no topo, cartões com holofote que segue o mouse e botões de salvar presos embaixo.
- "O que aconteceu" virou 5 cartões coloridos com uma dica em cada um. Demo agendada abre o quadro roxo; Negativa abre o vermelho.
- Nas abas de registro, a lateral mostra Últimos contatos e as Anotações fixas da ficha. No Retorno, o próximo contato fica em destaque com os últimos contatos ao lado.
- Cadastro em blocos com faixa de cor; Excluir separado em vermelho. Nenhum campo, botão ou regra mudou: só o visual.

## v189 — Conserto do topo das telas de registro
- Na gaveta grande, o "← Ficha da administradora" e o Fechar ficavam presos por cima do título; agora ficam no topo colorido, acima do nome.

## v190 — Achar dados pelo CNPJ (fichas sem CNPJ, como as do Agendor)
- Ficha sem CNPJ ganha o quadro **"Esta administradora está sem CNPJ"**: cola o CNPJ (ao colar já busca), o sistema confere os dígitos e mostra **"É esta empresa?"** com o cadastro da Receita (nome, razão social, cidade, situação, endereço, telefones, e-mail, tipo e donos), **sem gravar nada**.
- Avisos: cidade diferente da ficha, situação diferente de ativa, CNPJ excluído antes do sistema; CNPJ que já está em outra ficha fica bloqueado (não duplica).
- **Sim, é esta**: grava empresa e sócios (função `dados-cnpj`, ação `gravar`), põe o CNPJ na ficha e preenche razão social, endereço e cidade/UF só quando estavam vazios; depois procura o sistema e o WhatsApp pelo site (`buscar-administradoras`, ação `sistema`) e só grava o sistema na ficha quando ele foi identificado pelo link do portal. **Não é esta** volta para colar outro.
- Empresário individual / MEI não tem quadro de sócios na Receita: o titular (nome da razão social, sem CPF) entra em `socios` como "Titular (MEI)" ou "Titular (empresário individual)" e aparece como dono ("titular MEI").
- Ficha com CNPJ mas sem nenhum sócio guardado: ao abrir, busca a Receita uma vez (`dados-cnpj` gravar) e atualiza os donos.
- Função nova `dados-cnpj` (ações `ver` e `gravar`; exige login aprovado). Banco: `empresas.natureza_juridica` e `empresas.mei`.

## v191 — "É esta empresa?" mostra nome fantasia e razão social separados
- Nome fantasia (quando a Receita tem; se a BrasilAPI vier sem, usa o da OpenCNPJ) e razão social em linhas próprias; titular aparece como "titular MEI".

## v192 — Número errado no Como falar
- Números que vêm do cadastro do CNPJ (Receita) ou do site ganham o botão ✕ ("Não é desta administradora"): o número sai da lista daquela ficha e fica em "Marcados como errados", com **desfazer**. Números da própria ficha e dos contatos continuam sendo corrigidos em Editar cadastro.
- Banco: tabela `numeros_errados` (ficha_id, numero; só o dono da ficha ou a gestão marcam e desfazem).

## v193 — Raio-X: cidade do print lida de verdade
- A leitura do endereço do cartão do Google pegava a cidade só no formato "Rua, 12 - Cidade - UF"; com bairro antes ("Rua, 12 - Bairro, Cidade - UF, CEP", o formato normal do Google) a cidade ficava vazia e a busca parava em "Coloque a cidade". Agora a cidade é o trecho logo antes de " - UF" (UF conferida), mesmo com o endereço quebrado em duas linhas ou sem o rótulo "Endereço:".
- Se ainda assim não achar a cidade e o print tiver CEP, a cidade vem do CEP (BrasilAPI).

## v194 — Raio-X lê melhor o nome do print
- Nome do cartão do Google: vale primeiro a linha logo acima da nota ("3,8 ★★★★ 60 avaliações"); o texto do logo não engana mais.
- Letras soltas viram sigla ("J H I" = "JHI") dos dois lados da comparação.
- Palavras comuns (consultoria, imobiliária, administradora, condomínios…) não bastam para dizer que é parecida: sem uma palavra que diferencie, não lista empresas aleatórias e avisa para digitar o nome completo.

## v195 — Cadência WhatsApp depois de demo realizada
- A demo só para a cadência quando está agendada para hoje ou depois (ou agendada sem data). Demo realizada, ou agendada com a data já passada, não trava: dá para reenviar o material pelo WhatsApp.
- O aviso mostra a situação certa: "demo agendada para qua, 23/12" ou "Demo realizada em 23/07" (verde, com a cadência liberada). A data vem de `fichas.demo_em`.
- Cadência que o gatilho `registro_para_cadencia` parou por demo, quando a demo já passou, aparece como "demo realizada" e ganha o botão "Recomeçar a cadência", mesmo sem nenhum contato feito.
- Nome e WhatsApp ("Falando com") sempre podem ser preenchidos ou trocados, mesmo com a cadência parada ou concluída.

## v196 — Login vencido se renova sozinho
- Quando o banco responde 401 (login vencido, por exemplo depois de a aba ficar aberta muito tempo ou o computador entrar em suspensão), o app renova a sessão e repete o pedido, sem mostrar erro. Vale para todas as telas, porque fica no cliente do Supabase (`global.fetch` → `fetchComLogin`).
- Vários pedidos ao mesmo tempo esperam uma renovação só. Pedidos do próprio login (`/auth/v1/`) não passam por isso. Se a renovação falhar (login realmente encerrado), o erro aparece como antes.

## v197 — Pesquisa na lista da cidade (Prospecções novas)
- A busca da lista da cidade ganhou uma linha própria, larga, com ícone e a contagem do que achou ("3 encontradas").
- Busca por palavras-chave em qualquer ordem, sem acento nem maiúscula (`pxBate`): razão social, nome fantasia, donos, bairro, endereço, cidade, e-mail, site, sistema, status e números (telefone, WhatsApp, CNPJ). Ignora pontuação: "wj" acha "W.J.". Vale junto com os filtros de status.
- Se não achar nada na cidade aberta, mostra o que achou nas outras cidades do estado.
- A mesma busca vale na lista de todas as cidades (Já falei, Demo…).

## v198 — Lista da cidade com holofote e linha clicável (Prospecções novas)
- Clicar em qualquer lugar da linha abre a ficha (Enter ou espaço também). O botão "Abrir ficha" saiu; aparece "Abrir ficha →" ao lado do nome e uma seta no hover. "Registrar contato" / "Primeiro contato" continua como botão. Selecionar o telefone para copiar não abre a ficha.
- Holofote: a luz segue o mouse em todas as linhas ao mesmo tempo, na cor do status (`--luz`). Quadradinho com as iniciais (`pxIniciais`) na cor do status, faixa da esquerda que cresce no hover, ícones de bairro e telefone.
- Vale para a lista da cidade e para a lista de todas as cidades (Já falei, Demo…).

## v199 — Raio-X: nome em duas linhas e ficha mesmo sem CNPJ
- Print do Google com nome comprido quebra em duas linhas ("New Prime Gestão & Consultoria" / "Condominial"). O Raio-X junta com a linha de cima quando a linha logo acima da nota sozinha só tem palavras genéricas, começa minúscula, ou a de cima termina em "&", "de", "e"...
- Quando não acha o CNPJ (nem no sistema, nem na lista da cidade na fonte pública), mostra "Cadastrar e abrir ficha com esses dados": cria a ficha sem CNPJ com nome, telefone, cidade/UF e endereço do print (`origem` = "Raio-X"). Se já existir ficha sua com o mesmo telefone ou o mesmo nome na cidade, abre ela. O CNPJ se completa depois na ficha ("Achar dados pelo CNPJ").

## v200 — Oportunidades: Pesquisar no Google e Copiar nome
- A ficha aberta em Oportunidades ganhou, embaixo do nome, os mesmos botões da ficha da administradora: "Pesquisar no Google" (nome - cidade - UF numa aba nova) e "Copiar nome".

## v201 — Cadência WhatsApp: 3º contato com a Pasta Digital
- O 3º contato virou "Pasta Digital do condomínio" (antes "Pasta Interativa do síndico"). Saiu o aviso "o marketing vai mandar": a imagem oficial está em `cadencia/pasta-digital.png` e o cartão ganhou o botão "Baixar imagem" (campo `arquivo` em `CW`).
- Mensagem reescrita com o que a imagem mostra: gráficos de receitas e despesas, documentos num só lugar e aprovação do síndico em poucos cliques, vista pela administradora na hora. Registros antigos continuam com o texto de antes.

## v202 — Cadência WhatsApp: anexos abrem no sistema
- 2º contato ganhou a imagem oficial do fluxo financeiro com CheckPay (`cadencia/fluxo-financeiro-checkpay.png`) e o botão "Baixar imagem".
- Clicar no anexo do cartão (ex.: "Imagem do fluxo financeiro") abre a imagem ou o PDF numa janela no próprio sistema (`cwVer`), com Baixar e Fechar (Esc ou clique fora também fecham). Só fica clicável o anexo que tem arquivo (`arquivo` em `CW`).
- O 1º contato (PDF da apresentação) ainda não tem arquivo no sistema.

## v203 — Cadência WhatsApp: selo do cartão não corta
- No topo do cartão, "1º contato" fica numa linha só e o selo ("Pronto para enviar", "Agendado"...) desce para a linha de baixo quando não cabe, em vez de ficar cortado.

## v204 — Cadência WhatsApp: PDF da apresentação no 1º contato
- O 1º contato ganhou o PDF oficial da apresentação do SCC Online (`cadencia/apresentacao-scc-online.pdf`, 26 páginas): clicar em "PDF da apresentação" abre o PDF na janela do sistema, e o botão "Baixar PDF" baixa o arquivo para enviar no WhatsApp.
- Agora os três contatos têm o anexo no sistema.

## v205 — Cadência WhatsApp: sem o selo "Pronto para enviar"
- O 1º contato não mostra mais o selo "Pronto para enviar" (o cartão já fica em destaque); os três cartões ficam com o topo alinhado.

## v206 — Ficha da administradora abre como janela
- A ficha da administradora (e a tela de registrar contato) abre como janela no meio da área ao lado do menu, igual à de Oportunidades: fundo escuro desfocado, cantos arredondados, sombra e a mesma animação de entrada; a ficha rola por dentro da janela. Só CSS (`.gaveta-grande:has(.ficha-clara, .rg-painel-lg)`); as outras gavetas não mudam.

## v207 — Ficha: Fechar volta para o mesmo ponto da lista; Voltar só quando vem de outra tela
- Ao abrir a ficha, o app guarda onde a tela estava rolada (`S.yFicha`); ao fechar, volta exatamente para lá (não sobe mais tudo). Abrir a ficha na mesma tela não rola mais a página para o topo.
- "← Voltar para <tela>" só aparece quando a ficha foi aberta de outra tela (Agenda, Início, Raio-X...; `L.veioDe`, nomes em `NOME_TELA`). Aberta da própria lista, fica só "Fechar". Fechar sempre fecha a janela e deixa você onde estava.

## v208 — Botões do topo da ficha mais vivos
- Cidade e estado viraram uma etiqueta de vidro com ícone de localização, na mesma linha dos botões (saíram das etiquetas de cima).
- "Pesquisar no Google" ganhou uma luz azul, ciano e lilás girando na borda; no hover ela acelera, o brilho aumenta e a seta gira.
- "Copiar nome" virou botão de vidro com reflexo que segue o mouse (parado, o reflexo passeia sozinho); ao copiar, fica verde com "Copiado!".
- O fundo do botão do Google acompanha a cor do topo da ficha (muda com a etapa). Quem usa "reduzir movimento" no sistema vê os botões parados.

## v209 — Número do site: etiqueta com o endereço, clicável
- No "Como falar", o número que veio do botão de WhatsApp do site da empresa mostra o endereço do site (ex.: accontax.com.br) no lugar de "site", e clicar abre o site numa aba nova. O endereço vem de `empresas.site` (a ficha agora busca esse campo).
- Se a empresa não tiver site guardado, fica a etiqueta "site" de antes.

## v210 — Raio-X: vários prints da mesma administradora
- Na aba "Colar print" dá para juntar até 4 prints da mesma adm (cartão do Google, site, anúncio): colar de novo com Ctrl+V, arrastar vários de uma vez, escolher vários no clique ou usar o botão "Mais um print".
- Cada print é lido no navegador (Tesseract) e o sistema junta o que cada um trouxe: o nome vem de preferência do cartão do Google (linha acima da nota), os telefones de todos sem repetir, endereço, cidade e CEP do primeiro que tiver.
- CNPJ escrito em algum print (rodapé do site, por exemplo) é lido e conferido pelos dígitos verificadores; quando vem, a busca vai direto pelo CNPJ (certeza da empresa).
- Miniaturas numeradas no "Print lido", com ✕ para tirar um print (a busca roda de novo com os que ficaram).

## v211 — Barra de rolagem da ficha
- A barra de rolagem da ficha grande ficou fina, sem as setinhas e com folga em cima e embaixo, para não ser cortada pelos cantos arredondados (a seta de cima aparecia pela metade).

## v212 — Novo nome e app instalável
- O sistema passa a se chamar **Comercial PRG Software** em todo lugar (título da aba, tela de entrada, menu, e-mails, página 404). O endereço continua o mesmo.
- Virou app (PWA): `manifest.webmanifest` com nome, ícones (192, 512 e maskable para Android) e atalhos (Agenda, Raio-X, Administradoras). Ícones redesenhados nítidos com a marca PRG.
- Botão "Instalar o app" no menu lateral (some quando já está instalado). No Android e no computador abre a instalação do próprio Chrome; no iPhone mostra o passo a passo do Safari (Compartilhar > Adicionar à Tela de Início).

## v213 — Revisão para celular (Android e iPhone)
- Corrigido: no celular, a ficha (Registrar contato, Agendar demo, Enviar apresentação) ainda tentava duas colunas e a parte de registrar ficava com 0 de largura. Agora é uma coluna só abaixo de 900px.
- iPhone: campos com letra menor que 16px faziam o Safari dar zoom ao tocar. No celular e em telas de toque os campos ficam com 16px.
- Alvos de toque maiores no celular: busca da lista de administradoras, "editar" da Concorrência e dias da Agenda.
- Revisão feita em 375px (iPhone) e 360px (Android) em todas as páginas do menu, na ficha com as 5 abas, na ficha de Oportunidades e no Novo compromisso: sem nada vazando para os lados.

## v214 — Segunda revisão para celular (vista na tela, não só medida)
- Janelas por cima (ficha da adm, ficha de Oportunidades, Novo compromisso, modais) ficavam por baixo da barra azul do topo no celular, escondendo o "Fechar". Causa: `main` com z-index 2. Agora sobe acima do topo quando tem janela aberta.
- Ficha da administradora ocupa a tela inteira no celular; trilha Mapeamento → Contrato cabe sem cortar.
- Agenda: o bloco "Boa tarde / Hoje você tem..." tinha a coluna do texto com 0px (texto palavra por palavra e botão por cima). Agora é uma coluna com o botão na largura toda.
- Agenda, visão Mês no celular: compromissos viram tracinhos coloridos (azul, vermelho atrasado, roxo demo, verde pós-venda) e "+N"; tocar em qualquer parte do dia abre a lista do dia.
- Início: cartão de brecha da concorrência com número e botão alinhados.
- Abertura da Concorrência: "concorrentes vigiados" não fica mais em cima do título.
- v215: no celular, a escolha "Etapa no funil" do Registrar contato vai para a linha de baixo na largura toda (o texto ficava cortado).

## v216 — Listas em cartões no celular
- Mapeamento (e Região): no celular cada empresa vira um cartão com nome, CNPJ, telefone, sócio, sistema e contatabilidade, sem rolar para o lado. O botão de WhatsApp fica no canto do cartão.
- Administradoras: cada administradora vira um cartão com a cor da etapa na borda, sistema, etapa, último contato, retorno e condomínios; "Marcar todas" fica no topo da lista.

## v217 — Por dentro da Adm no celular
- No celular o passeio de elevador (cena presa na tela + ficha com rolagem própria dentro de uma moldura que também rolava) deu lugar a uma página simples: atalhos dos 8 andares no topo e os 8 departamentos inteiros um embaixo do outro, cada um com "Ver todos os andares". Só a página rola.
- A moldura (iframe) cresce do tamanho do conteúdo no celular. No computador continua o passeio 3D.

## v218 — Indicadores e tabelas no celular
- Indicadores: as abas Dia/Semana/Mês/Ano/Personalizado saíam do quadro e a tabela de detalhamento empurrava a página para o lado (no iPhone tudo ficava deslocado para a esquerda). Abas viram grade de 3; tabelas viram cartões.
- Toda tabela simples com 4 colunas ou mais vira cartões no celular (o nome de cada coluna aparece como rótulo, via data-l preenchido sozinho).
- Rede de segurança: no celular a página nunca fica mais larga que a tela (overflow-x: clip).
- v219: Por dentro no celular: texto de abertura fala em tocar num andar (não mais em elevador).
- v220: Agenda no celular: tocar em "+N" não abre mais a janelinha (que saía da tela e mostrava os compromissos como tracinhos); seleciona o dia e leva para a lista dele logo abaixo.
- v222: Agenda, Mês no celular: cada dia mostra o número de compromissos (vermelho se tem atrasado). Tocar no dia abre a lista dele numa janela que sobe de baixo, com cada compromisso tocável, igual à janelinha do computador.

## v224 — Mapeamento Brasil (Território e Balança)
- Página nova **Mapeamento Brasil** no menu (Prospecção, primeiro item; fora do menu de Vendedor, Pós-vendas e Gestor). Código em `brasil.js` (`window.MapaBrasil.montar(el, api)` e `.atualizar()`); o app entrega a moldura (`telaBrasil`, estável para o `renderDados` não trocar) e as funções em `montarBrasil()`. Quando chegam dados, `renderDados` chama `MapaBrasil.atualizar()`, que só repinta.
- Dados: todas as empresas da view `mapa` (ATIVA, sem removidas e sem exemplo), carregadas uma vez com `tudo()` (chave `mb-brasil`), e o status de cada CNPJ pelo mesmo `pxPorCnpj()` da aba Prospecções (nunca, tentei, falei, demo, sem interesse). Já falei = falei + demo + sem interesse.
- **Só conta quem tem canal de contato** (telefone não marcado como errado, WhatsApp, e-mail não errado ou site próprio). Sem nenhum canal fica fora da conta, numa lista "Sem canal de contato".
- **Nível provisório** calculado na hora: A = site próprio + telefone + (WhatsApp ou e-mail); B = dois canais; C = um canal. Prioridade na lista da cidade: nível, nunca tentei/tentei, sistema concorrente (Superlógica pesa mais) e `nota` (dados completos).
- **Território:** mapa Leaflet que desce de nível com a trilha Brasil › estado › cidade. Brasil: estados pintados pela cobertura (menos de 20 mapeadas em azul-claro; sem mapeamento em cinza). Estado: municípios pela cobertura, com rótulo das cidades mapeadas sem sobrepor. Cidade: pinos no endereço (`lat`/`lon` com `geo_precisao` rua, endereco ou bairro; bairro = contorno tracejado "local aproximado"), agrupados com `vendor/leaflet.markercluster.js` (anel colorido com a parte já falei/tentei). Ao lado: mini balança, cobertura (tentou ao menos 1x), alcance (falou com alguém), lista só do que está na tela por prioridade, "Sem localização no mapa" e "Sem canal". Clicar num pino ou na lista abre o cartão com sócios, telefone, canais, sistema, situação e **Abrir ficha** (`abrirFichaDaEmpresa`). Filtros: situação, só nível A, usa Superlógica. **Selecionar área** (arrastar um retângulo) e **Exportar Excel** das selecionadas (usa `exportar`).
- Base do mapa: a mesma da Região (OpenFreeMap vetorial, reserva no OSM), em cinza; fica mais apagada no Brasil e no estado e aparece inteira na cidade.
- Contornos: `geo/uf.json` e `geo/mun-UF.json` (IBGE via tbrugz/geodata-br, simplificados), ligados pelo código IBGE (`mapa.municipio_ibge`). O nome com acento da cidade vem do contorno.
- **Balança:** já falei x falta falar do Brasil ou de um estado; até 4 pesos por prato (3 maiores + Outras); a parte amarela do peso cinza é "tentei, não falei". Física de mola adaptada da "Garantia Risco Zero" (Upward). Clicar num peso: no Brasil abre a balança do estado; no estado lista as administradoras daquela cidade por prioridade (Abrir ficha, Ver no mapa).


## v225 · Mapeamento Brasil (nova versão)

- Página com abertura "PRG Software conquistando o Brasil" (logo, mapa com luzes, contadores e principais estados) e o botão **Abrir o Mapeamento Brasil**.
- **Planejar**: mapa de satélite (Sentinel-2 da EOX, com a imagem Blue Marble da NASA como reserva), estado › municípios, atalhos e pedido de mapeamento (tabela `pedidos_mapeamento`).
- **Subir lote**: conferência linha a linha (CNPJ e situação, nome, IBGE, ponto dentro do município, DDD, telefone de outra empresa, sócios, fonte). O que tiver dúvida espera a decisão. Na importação o sistema chama `dados-cnpj` (gravar) para trazer donos, endereço e telefones da Receita das empresas novas, e depois `importar_lote`, que só completa campos vazios.
- **Administradoras**: Estados › Cidades › cartões com donos, telefones (Ligar/WhatsApp), e-mail, site, endereço, sistema e ano de abertura.
- Arquivos: `brasil.js`, `brasil.css`, `geo/sat-br.jpg`. Saiu o markercluster (`vendor/`).

## v226 · Mapeamento Brasil mais leve

- A ficha aberta pelo Mapeamento Brasil abre por cima da página. Ao fechar, a tela volta como estava: aba, estado, cidade, filtros e rolagem.
- A página não é mais montada de novo a cada redesenho do sistema. A tela cheia fica fixa e só atualiza o que mudou, uma vez, quando muda o status de alguma administradora.
- Mapa: contornos em canvas, uma única camada para as luzes e nenhum desfoque por cima do mapa. Busca com espera curta ao digitar e cartões fora da tela sem desenho.

## v227 · Planejar claro e limpo

- Mapa sem satélite: só o Brasil (malhas do IBGE) sobre fundo claro, com halo suave no contorno (`geo/br.json`). Estados e cidades em tons do azul do sistema conforme a quantidade de administradoras. Pontos: azul-marinho para nunca tentei, amarelo para tentei e verde para já falei.
- Entrada da tela: abre em círculo a partir do botão da abertura, a barra desce, o mapa se aproxima e o painel chega em partes. Respeita "reduzir movimento".
- Painel do Brasil: "Para onde a PRG vai agora?", faixa de números, fila (quando houver pedido) e lista de estados clicável. Layout mais espaçoso, com painel de 480px.

## v228 · Estado que levanta e cartão da cidade

- Ao passar o mouse num estado (no mapa do Brasil), ele levanta com sombra e mostra as cidades por dentro, coloridas pelo mapeamento, com as administradoras.
- Clicar numa cidade (no Brasil ou dentro de um estado) abre o cartão dela: administradoras, já falei, tentei e nunca tentei, mais o botão **Enviar mapeamento**. O arquivo (.json ou .csv) vira um lote "Estado · Cidade" e abre direto em Subir lote para conferir.
- Para pôr cidades no pedido, use os atalhos do estado ("Capital e região", "Só as não mapeadas").

## v229 · Estado levantado mais bonito

- O estado mantém a cor ao levantar. Embaixo dele fica uma parede mais escura (efeito de bloco 3D) e uma sombra desfocada.
- As divisas das cidades ficam finas e discretas. As cidades com mapeamento aparecem num tom um pouco mais escuro, e a cidade sob o mouse clareia.
- O estado cheio fica embaixo das cidades, tapando as frestas entre elas.

## v230 · Pulinho no estado

- Ao passar o mouse, o estado dá um pulinho rápido e volta para o lugar, e fica destacado enquanto o mouse estiver em cima. As bolinhas das administradoras vão junto, então nunca somem. O mesmo vale ao passar o mouse na lista de estados.
- As cidades aparecem ao clicar no estado (como antes). O destaque da cidade dentro do estado não cobre mais as bolinhas.

## v231 · Estado aberto continua azul e volta natural

- Ao entrar num estado, as cidades ficam no tom de azul do próprio estado (as mapeadas mais escuras), e os outros estados aparecem em azul bem claro em volta, em vez de cinza.
- Para voltar ao Brasil: clique fora do estado, aperte Esc ou afaste o zoom. Clicar em outro estado troca direto para ele. A barra de cima mostra essa dica.
- Clicar num estado durante a entrada da tela não é mais desfeito pela animação de abertura.

## v232 · Mapeamento Brasil simples

- Uma tela só: título, botão **Importar planilha** e a lista das administradoras mapeadas. A abertura de cinema saiu.
- Importar: você escolhe o arquivo e aparece um resumo (novas, já existentes e as que precisam de decisão) com o botão Importar. Antes do resumo, a conferência continua rodando por trás.
- A lista mostra só as administradoras que vieram dos mapeamentos (`empresas.lote_id`, pela função `mapeadas()`), separadas por cidade: nome, bairro, CNPJ, situação, donos, telefones e botões de Ligar, WhatsApp, E-mail, Site e Abrir ficha. O mapeamento antigo do sistema não aparece nesta página (continua no resto do sistema).
- Planejar mapeamento continua num botão, também só com o que foi mapeado.

## v233 · Prospecções em ordem de força

- Administradoras › Prospecções novas: a cidade aparece em três abas, **Fortes**, **Para avaliar** e **Fora da fila** (com o motivo). Vale para todas as cidades mapeadas. As contas ficam em `forca.js` e nada é gravado no banco.
- Pontos: site próprio no ar 25, sistema conhecido 20, idade 8/15/20 (5, 10 e 20 anos), porte 10/15, telefone fixo 10, WhatsApp 5, mais de um CNPJ 5, carteira 5 (50 ou mais) ou 25 (100 ou mais). Forte: 55 pontos ou mais, com site, sistema, porte maior ou carteira de 100 ou mais. Modelo: Comsind (BH).
- CNPJs do mesmo site ou da mesma raiz viram uma linha só. O site só conta se o endereço parecer com o nome da empresa (o e-mail da Receita muitas vezes é do contador).
- Fora da fila: sem sinal de condomínio, recém-aberta sem site, só síndico profissional, sem contato ou já cliente da PRG.
- Ficha sem CNPJ é ligada pelo nome, quando só existe uma empresa com aquele nome na cidade. Só na tela: o botão abre a ficha que já existe, sem criar outra.
- Clicar na linha mostra por quem pedir (responsável da ficha ou sócio-administrador), plano B, sistema e como foi descoberto, um assunto e a frase de abertura. "Abrir ficha" e "Registrar contato" continuam.
- Etapa "Indisponível" com registro conta como "Tentei, não falei", e não mais "Nunca tentei".
- Cidades: nova ordem "Mais fortes" (padrão) e quantidade de fortes no cartão.

## v234 · Todos os estados, mapear com um clique

- Prospecções novas: botão **Todos os estados** abre os 27 em cartões. Os que têm administradoras mostram fortes e empresas (tabela `estados_forca`, atualizada quando alguém abre o estado). Nos outros, o clique já mapeia, começando pela capital (`UF_CAPITAL`).
- O trabalho (`pxTrabalhar`): acha as empresas da cidade, busca CNPJ, donos e telefones na Receita, abre os sites para achar sistema e WhatsApp, e a lista se reordena sozinha. Barra de progresso com **Parar**. Dá para usar o sistema enquanto isso, sem fechar a aba.
- Abaixo da lista: mapear outra cidade ou o estado inteiro (pede confirmação com o número de cidades).
- Ordem da página: estados, cidades, lista das administradoras, mapear mais, resumo do estado e cartões das cidades.
- A fonte ainda é a lista pública por atividade. Quando houver a chave do Google, só muda a origem dentro do mesmo clique.
- `mapearCidade` não redesenha mais a tela inteira quando se está fora de Mapeamento.

## v235 · Brasil explorado

- A página **Mapeamento Brasil** virou ilustrativa: mapa do Brasil em relevo que acende onde o comercial já chegou. Saíram Importar planilha e Planejar mapeamento (o código antigo está no histórico, v234; as tabelas `pedidos_mapeamento` e `lotes_mapeamento` continuam no banco).
- **Mapeada**: temos administradoras ativas da cidade. **Explorada**: já houve tentativa de contato com pelo menos uma. Etapa "Indisponível" sem conversa registrada conta só como tentativa.
- Caminho: Brasil → estado → cidade → administradora → ficha. Na cidade: Prospectadas, Tentei falar, Consegui falar e Faltam (cada número filtra a lista).
- Só lê dados: fichas e registros da equipe que a conta enxerga + a visão `mapa`. Cada administradora conta uma vez (pelo CNPJ ou, sem CNPJ, pelo nome na cidade). Nada é inventado: sem data de contato, entra só em "Hoje"; sem cidade, conta no total mas não aparece no mapa.
- Ficha da própria conta abre por cima do mapa. Administradora sem ficha: o clique cria a ficha, como em Prospecções.
- Arrastar move, rolagem dá zoom no ponto do mouse, botão direito gira; no celular, dois dedos. Mapa todo afastado: a rolagem desce a página.
- Arquivos: `brasil.js`, `brasil.css` (tudo dentro de `.bx`), `lib/three-0.158.0.min.js` (só carrega nesta página), `geo/explorado/` (estados, cidades e contornos por estado).

## v236 · Indicadores sem a Análise de Performance Comercial

- Saiu da página **Indicadores** (tela e PDF, para todos os papéis) o bloco "Análise de Performance Comercial", com os cards de destaques, atenção, gargalos, oportunidades de melhoria e projeções. O código antigo está no histórico, v235. Nenhum dado mudou.

## v237 · Conversão responde às duas perguntas do Matheus

- Aba **Conversão** (Indicadores): no topo, "Para quantas administradoras preciso ligar para agendar uma demo?" (administradoras contatadas ÷ demos realizadas) e "De todas essas demos, quantas preciso para fechar um contrato?" (demos ÷ contratos), com a conta embaixo. Entraram no lugar dos dois cards antigos; o funil vem logo depois.
- Os números saem de `conversao_dados` (dados reais) e são buscados de novo ao abrir a página e a cada 2 minutos com ela aberta. Contatada = ligação, WhatsApp ou e-mail; cada administradora conta uma vez.

## v238 · Indicadores: aba Resultados

- Terceira aba de **Indicadores** (só gestão): a planilha "Resultados comerciais" do Matheus, preenchida sozinha. Em cima, as linhas da planilha por semana, com o mês nas setas; embaixo, a conversão de leads em demos e de demos em contratos por mês.
- Dados pela função `resultados_prospeccao()` (por dia, só gestão), buscados ao abrir e de novo enquanto a página está aberta. Ligação: uma por administradora por dia, sem WhatsApp. Demos que o vendedor ou o gestor marcaram ficam de fora. Pendentes = administradoras com demo feita, menos contratos, menos negadas.
- As semanas são cortadas no dia 1 e no último dia: o total é sempre o do mês do calendário.

## v239 · Taxa de retenção junto dos contratos

- Onde aparece contratos fechados, aparece a retenção (contratos que ficaram ÷ contratos fechados, desde o começo): Início (Matheus, Léo e SDR), Indicadores (Visão geral, Conversão e Excel), Relatórios (tela e PDF, contando até o fim do período) e Oportunidades > Fecharam. A aba Resultados fica só com a planilha.
- Botão **Desistiu do contrato** na ficha de Oportunidades de quem fechou: data, motivo e se vale tentar de novo. O contrato continua contando como fechado; a administradora deixa de ser cliente e vai para "Retomar depois" ou "Negaram". Fechou de novo: a desistência deixa de valer.
- Tabela `contratos_encerrados`; funções `retencao_contratos()` e `encerrar_contrato()`.

## v240 · Legenda das pizzas

- Indicadores: com o menu aberto, os números da legenda encavalavam nos nomes. Agora, sem espaço ao lado, a legenda desce para baixo da pizza.

## v241 · Textos encavalados com o menu aberto

- Varredura de todas as telas, com o menu aberto e várias larguras. Corrigidos: Conversão (etiqueta "1 contrato" saía do cartão), Mapeamento (sistema em cima da contatabilidade; botões Ligação, WhatsApp e E-mail na ficha) e atalhos do Início da gestão.

## v242 · Agenda: Para não esquecer

- Aba **Para não esquecer** na Agenda (só SDR): a listinha pessoal de pessoas que valem a pena procurar de novo, com uma frase e uma etiqueta opcional (Tem chance, Foi aberto, Pediu para voltar). Ninguém entra nem sai sozinho. Mostra a última conversa e o retorno da ficha, com Ligar e WhatsApp.
- Tabela `para_nao_esquecer` (cada um só lê e grava a própria) e função `minha_lista_nao_esquecer()`.

## v243 · Agenda da equipe com as ligações

- A aba **Equipe** (dia, semana e mês) mostra as ligações marcadas das SDRs (retornos das fichas), de hoje em diante, com horário e nome da administradora. A anotação da ficha não aparece. Função `agenda_equipe_ligacoes()`.

## v244 · Equipe igual à Minha agenda da SDR

- As ligações aparecem todas, cada uma no seu dia. Em **hoje** entram também as atrasadas dos últimos 7 dias, com a data de origem em vermelho.

## v245 · Concorrência separa manutenção de problema

- Tabela **Quando / O que aconteceu / O que parece** em cada queda e em Por concorrente. O sistema classifica: provável manutenção, fora do horário de trabalho, problema de verdade, a confirmar, fora do ar agora.
- Queda até 2h, toda entre 0h e 6h, não vira brecha (categoria `manutencao`). Queda de novo em menos de 6h continua no mesmo aviso (`quedas`, `fora_min`, `trechos`). Regras nos gatilhos `queda_ao_abrir`, `queda_ao_fechar` e em `conferir_quedas()` (pg_cron, a cada 15 min).

## v246 · Concorrência: Reclame Aqui e nada repetido

- Reclamações do Reclame Aqui viram aviso (tipo `reclamacoes`), reunidas por problema, com o que não funciona, datas, links e sugestão para a ligação. Entram por `registrar_reclamacao()`, chamada pela tarefa agendada do Claude (segunda a sexta, 8h). A mesma reclamação nunca entra duas vezes.
- Notícia repetida vira link em "Também saiu em" (gatilho `noticia_ao_entrar`, função `juntar_eventos()`). Notícia cujo título não cita o concorrente nem condomínio não entra.

## v247 · Agenda: Lição de casa

- Aba **Lição de casa** (SDR e gestor): tarefas que precisam de um resultado, por dia, com placar do mês e meses anteriores. A SDR conta o que aconteceu e marca o próximo passo; o contato entra na ficha e o retorno é atualizado. Contato ou retorno registrado direto na ficha também atualiza a lição.
- O gestor acompanha e pode passar tarefa. Na ficha, botão **Pôr na lição de casa**.
- Tabelas `licao_tarefas` e `licao_passos`; funções `licao_lista`, `licao_criar`, `licao_passo`, `licao_mexer`; gatilhos `registro_na_licao` e `retorno_na_licao`.

## v248 · Lição de casa num quadro só

- Sem separar por data: cartões numerados na ordem da lista, painel com o andamento, marca-texto (coluna `grifada`) e a pergunta "o que aconteceu" numa janela. A data virou etiqueta no cartão.

## v249 · Lição de casa sempre completa

- **Nova tarefa** procura a administradora nas fichas e no Mapeamento e preenche telefone, cidade, sistema, condomínios e contato. Se não existir, cadastra na hora e a ficha nasce junto (`licao_busca`, `licao_anotar`). "Só um assunto" não cria ficha.
- O cartão avisa o que falta e abre para completar. Marca-texto e ordem da folha ligados (`licao_quadro`).

## v250 · Sem a faixa amarela da agenda

- A faixa "Você tem X retornos para hoje" saiu de todas as páginas. Os retornos ficam na Agenda, no número do menu e no cartão do Início; os avisos do navegador continuam.

## v251 · Pedir mapeamento num lugar só

- Topo do **Mapeamento**: "O que você quer mapear?", com estado, uma cidade ou o estado inteiro (confirma antes). O campo da cidade abre todas as cidades do estado, com busca, a capital primeiro e as já mapeadas marcadas. Código em `PM`/`pmHtml()`.
- O pedido roda pelo `pxTrabalhar` e abre Prospecções novas com o andamento e a lista em ordem de força.
- Prospecções novas: clicar num estado só abre a lista. Botão **Mapear mais** e aviso quando a capital ainda não foi mapeada (antes, estado com poucas empresas soltas, como a Bahia, parecia pronto).
