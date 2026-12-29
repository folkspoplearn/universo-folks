# LEIAME · Conteúdo do Empresarial ("Para o trabalho")

Histórico dos lotes do Empresarial, do Lote 41 ao Lote 62. A seção mais recente fica no fim.

**Estrutura atual (Lote 59):** Planeta = tema → **Curso = trilha, com 1 certificado** → **Capítulos** (os antigos "cursos" da biblioteca). No JSON, cada curso traz `chapters`, cada `unit` é um capítulo (`chapter: n`) e há uma única `exam` por curso. A Liderança tem 2 cursos; os demais temas, 1 cada.

**Formatos novos que o app ainda precisa renderizar** (aparecem como avisos no importador):
- `excel_scene` e `excel_task` (Lotes 58 e 59): cena com planilha e "prova" depois da resposta, e tarefa no simulador de Excel dentro da prática.
- `service_scene` e `widget_task` (Lote 60): cena de atendimento com reação do cliente e barra de satisfação, e widgets das aulas (conversa, postura, registro etc.) rodando dentro da prática.
- Widgets `LIGA` e `LACUNA`, e o personagem no `XL` (Lote 58).

## Lote 41 · Trabalho: Atendimento Call Center (27/11/2026)
Planeta `callcenter` com 4 cursos e 17 aulas em vídeo do Vimeo (links públicos, sem a chave `h`):
- `cc-fund` Fundamentos para Atendentes de Call Center (5 aulas) · `cc-com` Comunicação Avançada para Atendentes (4) · `cc-dif` Lidando com Situações Difíceis no Call Center (4) · `cc-perf` Alta Performance no Call Center (4).
- Cada aula: vídeo com pergunta de checagem, 1 ou 2 atividades e uma ligação simulada com o elenco (o cliente "na linha", barra de ligação em andamento). Prova final em cada curso.

**Widgets novos:** `ORDEM` (passos na ordem), `TAPW` (marcar palavras ou pausas na frase), `CRM` (simulador de registro: transcrição do cliente + campos + confirmação), `KPI` (turno de 5 ligações com TMA, FCR e nota), `BAT` (bateria de energia ao longo do turno). `CHAT` ganhou `call:true`.

**SCORM 1.2:** um pacote só para o tema inteiro (`Folks_Atendimento_Call_Center_SCORM12.zip`, gerado com `window.SCORM_THEME`): abre na tela do tema com os 4 cursos; conclui quando as 4 provas estão feitas; a nota enviada é a média das provas (mínimo 70); progresso de cada curso em `suspend_data` (cursos separados por `/`, notas por vírgula); sem XP, jornada, insígnia nem etiqueta Premium.

**Importador:** 0 erros.

## Lote 42 · Trabalho: Atendimento Presencial (27/11/2026)
Planeta `presencial` com 4 cursos e 18 aulas em vídeo do Vimeo: `pr-fund` Fundamentos do Atendimento Presencial (5) · `pr-com` Comunicação Avançada no Presencial (4) · `pr-dif` Lidando com Situações Difíceis no Presencial (5) · `pr-perf` Alta Performance no Presencial (4).
- Atendimentos simulados no balcão com o elenco (`CHAT` ganhou `place`: o local do atendimento, ex.: "Farmácia · balcão").
- Widget novo `POSE` (simulador de linguagem corporal): linhas com a opção certa e a errada; a confiança do cliente sobe ou desce e ele "pensa" em voz alta.
- Reaproveita `ORDEM`, `TAPW`, `BAT`, `FLIP` e `SORTG`.

**SCORM 1.2:** um pacote só para o tema (`Folks_Atendimento_Presencial_SCORM12.zip`), igual ao do Call Center.

**Importador:** 0 erros.

## Lote 43 · Trabalho: Ética e Compliance (27/11/2026)
Planeta `compliance` com 1 curso, `co-fund` Fundamentos do Compliance, 12 aulas em vídeo do Vimeo. Os nomes das aulas seguem os vídeos (os roteiros enviados eram de outra versão do curso; o conteúdo deles foi aproveitado onde os temas coincidem).
- Dilemas com o elenco: colega pedindo favor para o primo, fornecedor convidando para jantar, fiscal sugerindo “agrado”, colega sofrendo “piadas”, pedido de dados de cliente por telefone, concorrente propondo combinar preços.
- Widget novo `ETICA4` (simulador de decisão ética): para cada situação, as 4 perguntas (legal, ético, transparente, protege todos); um “não” encerra com “Pare. Não faça.”.
- `TAPW` ganhou `nx` (rótulo do botão de avançar) e é usado como detetive de e-mail falso.
- Ícone novo `shield`.

**SCORM 1.2:** um pacote só para o tema (`Folks_Etica_e_Compliance_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 44 · Trabalho: Comunicação (27/11/2026)
O planeta `comunicacao` deixou de ser só uma lista de nomes e agora tem 5 cursos com trilha, 5 aulas em vídeo cada (25 no total):
- `cm-assert` Comunicação Assertiva
- `cm-cnv` Comunicação Não Violenta
- `cm-story` Storytelling no Trabalho
- `cm-inter` Comunicação Interpessoal
- `cm-apres` Apresentações de Impacto

A trilha da empresa de exemplo que apontava para `comunicacao-0` agora aponta para `cm-assert`.

**O que tem nas aulas**
- Conversas com o elenco: cliente gritando, troca fora do prazo, renegociação de dívida, cliente que errou o cadastro, colega que interrompe, feedback de relatório, colega sobrecarregada, disputa por tarefa e objeção numa apresentação.

**Widgets novos (exigem desenvolvimento no app)**
- `SLOTS`: monta uma mensagem escolhendo a melhor peça para cada parte. É usado como tradutor CNV (observação, sentimento, necessidade e pedido), para montar histórias (contexto, conflito, ação e resultado), para dizer “não” com saída, para estruturar apresentações e para adaptar a mensagem a cada perfil.
- `MEDIDOR`: cada escolha sobe ou desce um indicador, e é preciso terminar acima da meta. É usado como simulador de confiança antes de apresentar e como “banco de confiança” da equipe.
- `PALCO`: é o `POSE` com a plateia no lugar do cliente.
- `TAPW` também serve para ênfase, pausas (`gap`) e muletas de linguagem.

A aula 5 da CNV (“Conexão e empatia no trabalho”) usa o vídeo 1164820440.

**SCORM 1.2:** um pacote só para o tema (`Folks_Comunicacao_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 45 · Trabalho: Diversidade e Inclusão (27/11/2026)
Planeta novo `diversidade` com 6 cursos e 27 aulas em vídeo:
- `di-fund` Fundamentos de Diversidade, Inclusão e Pertencimento (5 aulas)
- `di-ass` Impactos da Discriminação e do Assédio no Ambiente de Trabalho (4 aulas)
- `di-com` Comunicação Inclusiva e Comportamentos no Dia a Dia (4 aulas)
- `di-vies` Vieses Inconscientes e Como Reduzi-los (5 aulas)
- `di-micro` Microagressões e Como Evitá-las (5 aulas)
- `di-ali` Aliados e Construção de Ambientes Seguros (4 aulas)

**O que tem nas aulas**
- Conversas com o elenco: colega sempre interrompida em reunião, “piada” com o sotaque de um colega, colega que sofre assédio do gestor, líder que recebe uma denúncia contra o melhor vendedor, reparação depois de uma microagressão e colega surdo recém-chegado.
- Usa os widgets do Lote 44:
  - `MEDIDOR`: a “gota que pinga” no pertencimento, o banco de pertencimento e o clima da reunião (segurança psicológica).
  - `SLOTS`: a técnica do “por quê?”, critérios claros, resposta a uma microagressão e plano de hábito.
  - `TAPW`: caçador de expressões que excluem, detetive de vieses numa avaliação e triagem às cegas de currículos.

Os vídeos das aulas 2 e 4 do curso `di-ass` chegaram em 03/12: 1164844678/6788a0faf8 e 1164844753/d34beb28e8. As 27 aulas têm vídeo.

**SCORM 1.2:** um pacote só para o tema (`Folks_Diversidade_e_Inclusao_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 46 · Trabalho: Excel (03/12/2026)
Planeta novo `excel` com o **Excel Iniciante** em 5 cursos (os módulos), 5 aulas em vídeo cada:
- `xl-m1` Conhecendo o Excel
- `xl-m2` Primeiros Passos com Dados
- `xl-m3` Fórmulas e Funções Básicas
- `xl-m4` Organização e Visualização
- `xl-m5` Gráficos e Finalização

As aulas seguem os títulos dos vídeos no Vimeo, que diferem de parte dos roteiros enviados. Os IDs usam o formato `ID/hash`.

### Widget novo: `XL` (simulador de planilha) — exige desenvolvimento no app
É uma planilha de verdade com passos que o app confere sozinho. Tudo é declarativo, sem funções no JSON.

**Campos do widget**
- `data`: as linhas da planilha.
- `rows` e `cols`: tamanho da grade (até a coluna H).
- `style`: estilo por intervalo (`b`, `i`, `fs`, `al`, `bd`, `fmt`, `dec`).
- `cw`: largura das colunas, em caracteres.
- `start`: célula selecionada no início.
- `tools`: botões da faixa de opções.
- `chips`: atalhos de digitação (`=`, `SOMA(` etc.).
- `noType`: sem digitação.
- `file`, `files`, `fileData` e `formats`: painel Arquivo.
- `chart`: gráfico já criado no início.
- `steps[]`: os passos, cada um com `t` (texto), `h` (dica) e `ok` (condições).

**Condições de `ok`** (todas precisam ser verdadeiras)
- `sel`: intervalo selecionado.
- `txt`: texto digitado.
- `res`: valor calculado.
- `fx`: a fórmula contém termos.
- `type`: tipo do conteúdo (`numero`, `texto`, `data` ou `hora`).
- `st`: estilos.
- `fsmin`: tamanho mínimo da fonte.
- `fmt` e `dec`: formato de número e casas decimais.
- `cw` e `rh`: largura mínima da coluna e altura mínima da linha.
- `sorted`: `[col, asc|desc, de, até]`.
- `fon`: filtro ligado.
- `flt`: `[col, valor]` ou `null`.
- `frz`: `row`, `col` ou `both`.
- `print`: `{or, fit}`.
- `printed`: impressão concluída.
- `chart`, `crange`, `ctitle`, `cleg`, `clab` e `ccol`: gráfico.
- `saved`, `fname`, `ffmt`, `fnew` e `fopen`: arquivo.
- `did`: ações feitas.
- `empty`: células vazias.

**Avaliador de fórmulas (pt-BR)**
- `;` separa argumentos e a vírgula é o separador decimal.
- Operadores `+ - * / ^ %` e parênteses.
- Funções: SOMA, MÉDIA, MÁXIMO, MÍNIMO, CONT.NÚM e CONT.VALORES.
- Erros: #DIV/0!, #VALOR! e #NOME?.
- Inserir ou excluir linhas e colunas ajusta as referências das fórmulas.

A implementação de referência está no protótipo (`VW.xl`, `xEval`, `xOk`).

**Atalhos:** no Excel em português, Salvar é Ctrl+B e Negrito é Ctrl+N. O texto das aulas segue essa convenção.

**SCORM 1.2:** um pacote só para o tema (`Folks_Excel_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 47 · Trabalho: Experiência do Cliente (03/12/2026)
Planeta novo `cx` com 2 cursos de 5 aulas em vídeo cada:
- `cx-fund` Fundamentos de CX
- `cx-prat` CX na Prática: técnicas e estratégias

**O que tem nas aulas**
- Conversas: cliente que liga pela terceira vez, mala perdida no aeroporto e cliente presa no chatbot.
- `MEDIDOR`: termômetro da jornada e a maratona de CX ao longo de um ano.
- `SLOTS`: a cadeira vazia, do número à ação, mapa de dores da clínica e resposta a uma reclamação.
- `XL`: o simulador de planilha do Lote 46, usado para calcular o NPS.

**SCORM 1.2:** um pacote só para o tema (`Folks_Experiencia_do_Cliente_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 48 · Trabalho: Gestão de Conflitos (03/12/2026)
Planeta novo `conflitos` com 2 cursos de 5 aulas em vídeo cada:
- `cf-fund` Fundamentos da Gestão de Conflitos
- `cf-avanc` Técnicas Avançadas de Gestão de Conflitos

Os títulos dos 10 vídeos foram conferidos no Vimeo. As atividades foram ajustadas aos roteiros (03/12): estilos com os nomes do vídeo, CNV, os três pilares do respeito, espelho de Chris Voss, reenquadramento com as três perguntas, separar a pessoa do problema, mediação sobre a divisão de tarefas e acordo com clareza, compromisso e acompanhamento.

**O que tem nas aulas**
- Conversas: prazo prometido pelo comercial, colega chateada (técnica do espelho), colega que se exalta em reunião e mediação entre dois colegas.
- `MEDIDOR`: clima da equipe e termômetro da conversa.
- `SLOTS`: fato, impacto e pedido; espelhamento; reenquadramento; acordo com o quê, quem, quando e acompanhamento.
- `TAPW`: palavras que acendem o conflito.

**SCORM 1.2:** um pacote só para o tema (`Folks_Gestao_de_Conflitos_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 49 · Trabalho: Gestão de Tempo (03/12/2026)
O planeta `tempo` deixou de ser só uma lista de nomes e agora tem 4 cursos com trilha, 5 aulas em vídeo cada:
- `tm-fund` Fundamentos da Gestão de Tempo
- `tm-tec` Técnicas de Produtividade
- `tm-equipe` Produtividade no Trabalho em Equipe
- `tm-foco` Alta Performance e Foco

Os links que estavam fora de ordem foram conferidos no Vimeo. As atividades seguem os roteiros.

### Widget novo: `KANBAN` — exige desenvolvimento no app
- Campos: `cards[]` (cada um é `[título, prazo, mensagem ao concluir]`), `wip` (limite de tarefas em andamento, padrão 2), `cols` (padrão: A fazer, Em andamento e Concluído) e `fb`.
- Tocar no cartão o move para a próxima coluna. O cartão só entra em andamento se o limite permitir.
- Conclui quando todos os cartões chegam à última coluna.

**Outros widgets usados**
- `XL`: diagnóstico dos ladrões de tempo e cronograma de projeto com datas.
- `MEDIDOR`: dia de rotina, manhã de pomodoros, tríade do tempo, academia do foco e semana de energia.
- `SLOTS`: monte o seu dia, reunião semanal, matriz de competências, ambiente preparado e blocos de foco.
- Conversas: reunião sem pauta, delegação com confirmação e dizer não a um projeto.

**SCORM 1.2:** um pacote só para o tema (`Folks_Gestao_de_Tempo_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 50 · Trabalho: Inteligência Emocional (03/12/2026)
O planeta `ie` deixou de ser só uma lista de nomes e agora tem 5 cursos com trilha, 17 aulas em vídeo no total:
- `ie-fund` Fundamentos da Inteligência Emocional (3 aulas)
- `ie-auto` Autoconsciência e Autogestão (3 aulas)
- `ie-emp` Empatia no Ambiente de Trabalho (4 aulas)
- `ie-soc` Habilidades Sociais e Relacionamentos (4 aulas)
- `ie-perf` Inteligência Emocional para Alta Performance (3 aulas)

Os links fora de ordem foram conferidos no Vimeo. Os roteiros 3 e 4 de Empatia têm os números trocados no nome do arquivo; as aulas seguem a ordem dos vídeos.

### Widget novo: `RESP` (respiração guiada 4-4-4) — exige desenvolvimento no app
- Campos: `cycles` (padrão 3) e `fb`.
- Um círculo cresce e diminui: inspire 4 s, segure 4 s, solte 4 s, com contagem regressiva e indicação do ciclo.
- Conclui ao terminar todos os ciclos (36 s no padrão).

**Outros widgets usados**
- `SLOTS`: emoção ou razão, qual é o pilar, nomear a emoção, da emoção à escolha, além das palavras, trocar o rótulo, reescrever com IE, reconhecimento genuíno e plano sem burnout.
- `MEDIDOR`: gestor com prazo curto, conta da confiança, o termostato na crise e o e-mail difícil.
- Conversas: cliente que critica, colega sobrecarregado e conflito de prazo.

**SCORM 1.2:** um pacote só para o tema (`Folks_Inteligencia_Emocional_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 51 · Trabalho: Liderança de Alta Performance (03/12/2026)
O planeta `lideranca` deixou de ser só uma lista de nomes e agora tem 5 cursos com trilha, 25 aulas em vídeo no total (5 por curso):
- `ld-prob` Resolução de Problemas
- `ld-pess` Gestão de Pessoas
- `ld-com` Como Comunicar e Inspirar
- `ld-dev` O Líder se Desenvolve Sempre
- `ld-incl` Liderança Inclusiva

Os links chegaram como links de compartilhamento do Vimeo (`vimeo.com/share/...`) e foram convertidos para `ID/hash`. A trilha de exemplo "Gestores", que apontava para `lideranca-1`, agora aponta para `ld-pess`.

**Sem widget novo.** Os usados:
- `MEDIDOR`: decidir sem travar, 30 minutos para a reunião, uma semana inspirando e a reunião dos extrovertidos.
- `SLOTS`: liderança por perfil, o que motiva cada um, os 4 passos de delegar, elogio no canal certo, da ordem à comunicação, montar o feedback, rituais do time, agenda do líder, barreiras ocultas e montar um time diverso.
- `SORTG`: decisão grande ou pequena, matriz impacto × esforço (4 grupos), ouvir ou decidir, delegar/largar/microgerenciar, tipos de ritual, tipos de barreira oculta, entre outros.
- `ORDEM` (5 porquês), `TAPW` (rótulos no feedback), `PALCO` (comunicação não verbal) e `FLIP`.
- Conversas: anúncio do bônus cancelado, os dois vendedores, o cliente perdido, receber o feedback "você interrompe demais" e a piada sobre a origem de um colega.

**SCORM 1.2:** um pacote só para o tema (`Folks_Lideranca_de_Alta_Performance_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 52 · Trabalho: Negociação (03/12/2026)
O planeta `negociacao` deixou de ser só uma lista de nomes e agora tem 5 cursos com trilha, 30 aulas em vídeo no total:
- `ngc-bas` O Básico Funciona (10 aulas)
- `ngc-pres` Negociação sob Pressão (5 aulas)
- `ngc-colab` Negociação Colaborativa (5 aulas)
- `ngc-psi` Psicologia da Negociação (5 aulas)
- `ngc-est` Negociação Estratégica (5 aulas)

Os links que estavam fora da ordem de upload foram conferidos pelo título no Vimeo: a ordem da lista está certa.

**Sem widget novo.** Os usados:
- `MEDIDOR` (simulações de negociação): "vai, quebra essa pra mim", a reunião importante (cautela × medo), o relógio da reunião, a conta da confiança e os caminhos da negociação.
- `RESP`: respirar antes de responder ao ultimato do cliente.
- `SLOTS`: ajustar a abordagem a cada tipo de cliente, montar o argumento, responder objeções, perguntar na hora certa, reenquadrar o pensamento, estratégias para clientes difíceis, virar o jogo, do interesse ao ganha-ganha, o pacote de valor, a motivação invisível, ajustar ao perfil, a âncora certa, montar o plano (com BATNA), destravar com cenários, escolher os indicadores, a parceria das três empresas e o resumo do acordo em três frases.
- `SORTG`, `ORDEM` (5 etapas da negociação e fechamento de acordo complexo) e `FLIP`.
- Conversas: o plano mais barato (sondagem), "tá caro demais", "vou pensar e te aviso", a última oferta e os 5% de desconto.

**SCORM 1.2:** um pacote só para o tema (`Folks_Negociacao_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 53 · Trabalho: NR-1 (03/12/2026)
Planeta novo, `nr` (NR-1), com 8 cursos e trilha, 17 aulas em vídeo no total:
- `nr-fund` Fundamentos da NR-1 e Responsabilidades (3 aulas)
- `nr-gro` GRO e PGR na Prática (2)
- `nr-inv` Inventário de Perigos e Avaliação de Riscos (2)
- `nr-plano` Plano de Ação e Controle (2)
- `nr-psi` Fatores de Risco Psicossociais (2)
- `nr-emerg` Preparação e Resposta a Emergências (2)
- `nr-terc` Integração com Contratadas e Terceiros (2)
- `nr-cap` Capacitação, EAD e Auditoria (2)

A aula "Regras de capacitação" chegou sem roteiro. As atividades dela seguem o item 1.7 da NR-1: tipos de treinamento (inicial, periódico e eventual), dados do certificado, tempo de treinamento como jornada, EAD pelo Anexo II e convalidação de treinamentos. Os links dos dois vídeos de emergência, fora da ordem de upload, foram conferidos pelo título no Vimeo.

**Sem widget novo.** Os usados:
- `XL`: calcular o nível de risco (gravidade × probabilidade) no inventário e achar a prioridade número 1.
- `MEDIDOR`: seis meses de acompanhamento do plano de ação e a evacuação depois do alarme de incêndio.
- `SLOTS`: o prédio em reforma (hierarquia de controle), a caminhada de inspeção, a linha do plano de ação e o plano de emergência da padaria.
- `SORTG`, `ORDEM` (hierarquia de controle, ciclo do GRO e primeiros socorros) e `FLIP`.
- Conversas: o capacete do Pedro, a colaboradora sobrecarregada, a integração da equipe terceirizada e a auditora.

**SCORM 1.2:** um pacote só para o tema (`Folks_NR-1_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 54 · Trabalho: NR-5 · CIPA (03/12/2026)
Planeta novo, `cipa` (NR-5), com 5 cursos e trilha, 20 aulas em vídeo (4 por curso):
- `c5-fund` Fundamentos e Objetivo da CIPA
- `c5-org` Organização e Funcionamento da CIPA
- `c5-inv` Investigação de Acidentes e Medidas Preventivas
- `c5-sipat` Campanhas, SIPAT e Engajamento dos Colaboradores
- `c5-cult` Cultura de Segurança e Sustentabilidade da CIPA

Os dois links fora da ordem de upload ("Comunicação com os trabalhadores" e "Indicadores e resultados da CIPA") foram conferidos pelo título no Vimeo. O roteiro da SIPAT veio com o título de outra aula no cabeçalho; usei o título da lista.

**Sem widget novo.** Os usados:
- `XL`: painel da CIPA, com o percentual de ações concluídas no semestre e o formato de porcentagem.
- `MEDIDOR`: a reunião mensal e a passagem de bastão entre gestões.
- `SLOTS`: encaminhamentos da inspeção, ação corretiva para cada causa, linha do plano de ação, o que os dados dizem, programação da SIPAT, campanha contra a pressa, reconhecimento e do indicador à ação.
- `SORTG`, `ORDEM` (eleição, do risco à ação, depois do acidente) e `FLIP`.
- Conversas: o colega que conta um caso de assédio ao cipeiro (orientar para o canal formal, sem investigar), o tombo no almoxarifado (preservar a cena) e o gerente que quer um culpado.

**SCORM 1.2:** um pacote só para o tema (`Folks_NR-5_CIPA_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 55 · Trabalho: NR-6 · EPI (03/12/2026)
Planeta novo, `epi` (NR-6), com 5 cursos e trilha, 20 aulas em vídeo (4 por curso):
- `e6-fund` Fundamentos e Responsabilidades da NR-6
- `e6-tipos` Tipos de EPI e Aplicações Práticas
- `e6-uso` Uso, Manutenção e Substituição
- `e6-gest` Gestão e Controle de EPIs
- `e6-cult` Cultura de Segurança e Comportamento Preventivo

Os títulos seguem os vídeos do Vimeo, conferidos um a um onde a lista e os roteiros divergiam:
- Gestão, aula 2: o vídeo é "Treinamento e conscientização dos colaboradores", que não tem roteiro próprio. As atividades vêm das obrigações de treinamento dos outros roteiros.
- Gestão, aula 3: o vídeo é "Inspeções, auditorias e conformidade legal", e junta os roteiros "Inspeções e auditorias internas" e "Conformidade legal e responsabilidades".
- Cultura, aula 4: o vídeo é "Resumindo a NR-6", com o roteiro "Construindo e mantendo uma cultura de proteção".

**Sem widget novo.** Os usados:
- `XL`: consumo de luvas por setor (dados de EPI que alimentam o PGR).
- `PALCO`: o espelho do EPI (ajuste de capacete, óculos, luvas, respirador e cinturão).
- `MEDIDOR`: turno seguro.
- `SLOTS`: EPI certo para o risco, proteção de cabeça e face, qual respirador, kit dos setores críticos, onde guardar, montar o treinamento, achados de auditoria, padrões do PGR e desmontar a desculpa.
- `SORTG`, `ORDEM` (teste de vedação, ciclo do EPI) e `FLIP`.
- Conversas: o respirador do Rafael ("é rapidinho") e a entrega de EPI ao novato.

**SCORM 1.2:** um pacote só para o tema (`Folks_NR-6_EPI_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 56 · Liderança: curso novo "Sou um Novo Líder" (03/12/2026)
O planeta `lideranca` ganhou um 6º curso, que é o primeiro da lista:
- `ld-novo` Sou um Novo Líder (5 aulas): o choque da primeira liderança, de colega a líder, os erros mais comuns da primeira liderança, como se organizar nas novas responsabilidades e a importância de pedir ajuda e ter mentores.

Os links fora da ordem de upload (aulas 1 e 2) foram conferidos pelo título no Vimeo.

**Sem widget novo.** Os usados:
- `MEDIDOR`: sua primeira semana como líder.
- `SLOTS`: corrigir os 3 erros, montar a semana do líder e a quem pedir ajuda.
- `SORTG`: amigão × equilíbrio × chefe durão, qual é o erro, priorizar × planejar × delegar e força × armadilha.
- Conversa: o relatório atrasado do amigo que virou liderado.

**SCORM 1.2:** o pacote do tema (`Folks_Lideranca_de_Alta_Performance_SCORM12.zip`) foi gerado de novo, agora com os 6 cursos.

**Importador:** 0 erros.

## Lote 57 · Trabalho: Transporte e Logística (04/12/2026)
Planeta novo, `transp` (motorista de carga e ajudante de logística), com 8 cursos e trilha, 40 aulas em vídeo (5 por curso):
- `tl-antes` Antes de Sair: Veículo, Carga e Documentos
- `tl-ajud` Primeiros Dias do Ajudante
- `tl-dir` Direção Segura no Dia a Dia
- `tl-carga` Carregar e Descarregar sem se Machucar
- `tl-impr` Imprevistos e Proteção da Carga
- `tl-entr` Carga Certa, Entrega Certa
- `tl-efic` Motorista Eficiente e Saudável
- `tl-cresc` Cuidar de Você e Crescer na Função

Os roteiros vieram em 4 arquivos ("ondas"), cada um com 10 aulas e os prompts do Flow. Só os roteiros foram usados. Os links fora da ordem de upload foram conferidos pelo título no Vimeo.

**Sem widget novo.** Os usados:
- `XL`: plano da viagem (trânsito + paradas + folga, em minutos e em horas).
- `MEDIDOR` (7 simulações): antes de arrancar no semáforo, viagem com temporal, guiar a ré, telemetria, dia de 35 graus e outras.
- `PALCO`: descer do baú e a postura na porta do cliente.
- `SLOTS`: regra dos segundos, arrumar a carroceria, carga × nota, perguntas do primeiro dia, conferir antes de fechar, abordagem, jornada, pneus e dia puxado.
- `SORTG`, `ORDEM` (checklist, etapas do dia, ré, pane, ordem de carga, entrega, quase acidente, carreira) e `FLIP`.
- Conversas: combinados com o motorista, aviso à base, o estranho no posto, avaria na entrega e dor nas costas.

**SCORM 1.2:** um pacote só para o tema (`Folks_Transporte_e_Logistica_SCORM12.zip`).

**Importador:** 0 erros.

## Lote 58 · Excel 2.0 (piloto da nova metodologia corporativa) + correções gerais (07/12/2026)
**Excel 2.0.** Os cursos `xl-m1` a `xl-m5` foram refeitos, e as aulas deixaram de ter um formato fixo:
- Depois do vídeo, a pergunta é de situação de trabalho, não de decorar.
- Cada aula mantém o passo a passo guiado no simulador e ganha um **pedido de trabalho**: um personagem do elenco pede algo, e a pessoa resolve direto na planilha, só com dica opcional. São 19 pedidos no total.
- Quando o assunto pede, entram formatos variados: Ligue os pares, Complete com as peças, classificação em grupos, ordem e uma conversa (diagnosticar por que o total não fecha).
- As práticas viraram perguntas de situação de trabalho (75 novas). Também foi criada uma revisão final do Excel.
- **Planilha livre:** um simulador sem passos e com todas as ferramentas. Fica sempre à mão, no botão do topo de qualquer aula e na trilha do Excel, e guarda o que a pessoa fez. Para ligar em outro tema, basta `sandbox:'xl'` no tema.

**Widgets novos.**
- `LIGA` (Ligue os pares): `pairs:[[esquerda, direita, porquê?, erro?]]`. A pessoa toca na esquerda e depois no par.
- `LACUNA` (Complete com as peças): `rounds:[{t:'texto com ___', gaps:[...], bank:[...], fb, w?}]`.
- `XL` com personagem: os campos `who` (id do elenco), `whoN` (nome · cargo), `ask` (o pedido) e `thanks` (a resposta ao terminar). O personagem reage feliz quando o pedido é concluído.

**Correções gerais (todos os temas).**
- A tela de aula concluída, o resultado, a insígnia e o guia da aula agora usam o **avatar completo do planeta** (antes só o capacete).
- O som de fim de aula virou um toque curto e baixo, mais baixo ainda no SCORM. Os acordes de violão e os raios ficaram só no planeta Música.
- Vídeo do Vimeo que não carrega não trava mais a aula: o botão para seguir libera junto com o link "Assistir no Vimeo".
- Os ícones das unidades do Excel e de Experiência do Cliente apareciam como texto e foram corrigidos.

**SCORM:** todos os pacotes de tema foram gerados de novo, com as correções.

**Importador:** 0 erros.

## Lote 59 · Estrutura Tema → Curso → Capítulos + treinos com simulação no Excel (07/12/2026)
**Nova estrutura (vale para todos os temas corporativos).**
- **Planeta = tema.**
- **Curso = trilha**, com **um certificado**.
- **Capítulos** = os antigos "cursos" da biblioteca, que agora ficam dentro do curso.
- Cada tema tem 1 curso, exceto a Liderança, que tem 2: **Sou um Novo Líder** e **Liderança de Alta Performance**. O planeta passou a se chamar **Liderança**.
- Nomes dos cursos: **Excel Iniciante** e "Tema · Nível 1" nos demais (por exemplo, Comunicação · Nível 1). O próximo curso de um tema entra como Nível 2, com trilha e certificado próprios.
- No JSON, cada curso traz `chapters` (nomes dos capítulos). Em `units`, cada unidade é um capítulo, com o campo `chapter: n` e todas as aulas e práticas dele em `lessons`. Cada capítulo com mais de uma aula ganha uma "Revisão do capítulo". Há uma única `exam` (Certificação) por curso.
- O progresso não se perde: os ids das etapas são os mesmos de antes.

**Excel: treinos com simulação.** As práticas de cada aula ("Na prática") e o "Treino do capítulo" não são mais perguntas soltas. Elas trazem:
- **Cena** (`methodology: excel_scene`): um personagem faz um pedido (`scene.character`, `scene.says`) e a planilha aparece (`scene.sheetBefore`). A pessoa escolhe a resposta e, depois, vem **a prova na planilha** (`scene.sheetAfter` + `proofCaption`), com os destaques `hl` (ok / rg / bad / sel). Os dados da planilha seguem o mesmo formato do widget `XL` (`data`, `style`, `sel`, `chart`, `frz`, `flt`, `file`). São 51 cenas.
- **Tarefa no simulador** (`type: SIMULATOR`, `simulator.id: excel`, `methodology: excel_task`): o personagem (`requestedBy`) pede e a pessoa resolve na planilha. O acerto acontece quando todos os `steps.ok` são cumpridos, com a mesma regra do widget `XL`. São 24 tarefas, todas testadas. Se a pessoa desistir ("ver como faz"), a tarefa volta uma vez só.

**SCORM:** agora é **um pacote por curso**, com o nome do curso. São 18 pacotes no total; a Liderança tem 2.

**Importador:** 0 erros.

## Lote 60 · Atendimento (Call Center e Presencial): treinos com simulação (07/12/2026)
As práticas das 35 aulas de **Atendimento Call Center · Nível 1** e **Atendimento Presencial · Nível 1** seguem agora o modelo do Excel. Cada aula tem "Na prática", com 2 cenas e 1 tarefa, e cada capítulo termina com um "Treino do capítulo".
- **Cena de atendimento** (`methodology: service_scene`, campo `serviceScene`): o cliente fala (`who`, `label`, `says`) e a pessoa escolhe a resposta. Cada opção traz `reaction` (o que o cliente responde), `satisfaction` (0 a 100) e `why`. Depois da resposta aparece "Como a conversa segue", com a fala escolhida, a reação do cliente e a barra de satisfação. Se a resposta for errada, aparece também "O caminho que funciona" (a 1ª opção do array é a melhor). `principle` é a frase final. São 70 cenas.
- **Simulador dentro da prática** (`type: SIMULATOR`, `methodology: widget_task`): os widgets das aulas agora também rodam dentro da prática.
  - `simulator.id` indica o widget: `dialog` (conversa simulada, mesmo formato do `CHAT`), `crm`, `pose`, `tapw`, `ordem`, `sortg` ou `liga`.
  - O acerto acontece quando o widget fica concluído, com a mesma regra das aulas. Na conversa, é chegar ao final bom.
  - São 35 tarefas: 18 conversas, 3 de postura, 3 de "caça às muletas", 5 de ordem, 3 de classificar, 2 de ligar e 1 de registro no sistema. Todas testadas.
- Pular uma tarefa mostra o caminho certo, e ela volta uma vez só no mesmo treino.

**SCORM:** os 18 pacotes foram gerados de novo, porque o motor mudou para todos. O de Call Center foi testado no LMS (conclusão, nota e retomada).

**Importador:** 0 erros.

## Lote 61 · SCORM sem voz (08/12/2026)
Nos pacotes SCORM a narração por voz está desligada: nenhuma fala sintetizada nem áudio de narração. No app e na web nada muda. Os 18 SCORMs foram gerados de novo.

## Lote 62 · Produtividade e Comunicação de Alta Performance (29/12/2026)
**Conteúdo novo**
- **Planeta novo: Produtividade** (`produtividade`), com 1 curso, **Como Ser Mais Produtivo**: 1 capítulo, 13 aulas em vídeo e certificado.
- **2º curso do planeta Comunicação: Comunicação de Alta Performance: Situações Críticas**, com 2 capítulos, 24 aulas em vídeo e certificado próprio.
  - Mensagem que Chega (13 aulas)
  - Comunicação em Situações Críticas (11 aulas)
- O Empresarial passa a ter 18 planetas e 385 aulas em vídeo.

**Vídeos**
- Os 97 vídeos que estavam só com o ID agora têm `ID/HASH`, no mesmo formato dos outros.
- Comunicação · Nível 1, Storytelling, aulas 4 e 5: os dois vídeos estavam trocados entre si (os nomes no Vimeo estão invertidos). Conferido pela legenda e corrigido.

**Mídia dos simuladores**
- Os 6 simuladores novos (`SIM`: `pv_prazo`, `pv_mail`, `pv_rev`, `pv_ia`, `ca_bat`, `ca_tom`) estão em `conteudo/vida/midia/simuladores-trabalho.json`. Ficaram nessa pasta porque é a única que o `backend/scripts/lesson-media.mjs` lê. O script roda sem recusar nada.

**O que falta no app**
- `serviceScene.meterLabel` (campo novo, opcional): nome do medidor da cena, por exemplo "Confiança no prazo" ou "Clareza da mensagem". Hoje a web e o app mostram sempre "Satisfação". Sem esse campo, continua "Satisfação". O adaptador do `content-ingest` também precisa deixar o campo passar.
- `lacuna` como simulador da prática: o `activityOf` já monta a atividade, mas falta incluir em `KNOWN_SIMULATORS` para sair do aviso.

**Aulas que não batiam com o vídeo (corrigidas)**
- **Ética e Compliance · Nível 1:** as aulas tinham sido escritas pelos nomes dos vídeos no Vimeo, que estavam errados. Foram refeitas a partir dos roteiros originais: título, texto, checagem, atividades, práticas e prova. Os vídeos e a ordem são os mesmos.
  - Aulas novas: Corrupção, Fraudes, Lavagem de dinheiro e Encerramento.
  - Conflitos de interesse e Presentes foram para a aula do vídeo certo. LGPD e Segurança da informação viraram uma só, Proteção de informações e registros.
  - Saíram, por não terem vídeo: Fornecedores, clientes e concorrentes; Consequências e sanções.
- **NR-6 · EPI · Nível 1:** corrigidas as aulas 2 e 3 do capítulo 4 (Inspeções e auditorias internas; Conformidade legal e responsabilidades) e a aula 4 do capítulo 5 (Construindo e mantendo uma cultura de proteção).
- Unidades, quantidade e posição das aulas não mudaram.

**Importador:** 0 erros.
