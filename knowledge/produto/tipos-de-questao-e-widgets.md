# Tipos de questão, widgets de aula e metodologias

> tags: tipos de questão, questão numérica, ordenar, montar frase, ligar pares, classificar, simulador, mito ou verdade, widget, confere rapidinho, metodologia, gerador, prática infinita, resposta do aluno | ver ADR 0011

## Tipos de questão
| Tipo | O aluno faz | Campos no conteúdo | Resposta enviada à API |
|---|---|---|---|
| `SINGLE_CHOICE` | escolhe 1 alternativa | `options[{text,isCorrect,feedback?}]` | `optionIds: [id]` |
| `MULTIPLE_CHOICE` | marca todas as certas | idem | `optionIds: [...]` |
| `TRUE_FALSE` | mito ou verdade | 2 `options` | `optionIds: [id]` |
| `NUMBER` | digita o número | `answer` (aceita "1.900"), `tolerance?` | `value: 1900` |
| `ORDER` | põe os passos em ordem | `pieces`, `answer` (mesmas peças na ordem certa) | `sequence: [...]` |
| `BUILD_SENTENCE` | monta a frase com blocos (pode ter peça a mais) | `pieces`, `answer` | `sequence: [...]` |
| `MATCH_PAIRS` | liga esquerda e direita | `pairs[{left,right}]` | `pairs: [{left,right}]` |
| `CLASSIFY` | põe cada item no grupo | `groups`, `items[{text,group,feedback?}]` | `assignments: [{item,group}]` |
| `SIMULATOR` | mexe nos sliders até a meta | `simulator{id,initial,locked}`, `note?` | `simulator: {correct, values?}` (o app aplica a regra) |

Campos comuns a todos os tipos:
- `explanation`: mostrada depois da resposta.
- `methodology`: formato de origem, por exemplo `calc_number` ou `listen_choose`.
- `timeLimitMs`: tempo da questão.
- `visual`: imagem SVG mostrada **antes** da resposta.
- `visualAfterAnswer` e `speakAfterAnswer`: mostrados só **depois** da resposta.
- `audio {kind:"TTS", lang, text}`: falado pela voz do aparelho.
- `visual.speaker` (lista de chaves do elenco, ex.: `["rafael"]`): o personagem aparece **grande** à esquerda e o texto do visual (contexto do diálogo ou frase com lacuna) fica num balão à direita. Sem texto, o balão mostra a frase do guia. Nessa tela o astronauta sai e quem reage é o personagem: `neutral` durante a pergunta, `happy` no acerto, `unsure` no erro. É o layout A do protótipo, decisão do cliente de 2026-11-24. Vale também para os diálogos (`CHAT`). As crianças da Escola não mudam. `parseVisual` devolve `speaker` junto.

### Interações de instrumento (chegam como `SIMULATOR`)
O conteúdo do Claude traz três interações de instrumento como `SIMULATOR`. A regra de acerto roda no app, como nos sliders:
- `simulator.id = "build_chord"`: monte o acorde no braço do violão. Campos: `chord` e `shape {f: casas por corda (-1 = não toca), d: dedos}`.
- `simulator.id = "tap_fretboard"`: toque a casa certa no violão. Campos: `string`, `fret` e `label?`.
- `simulator.id = "tap_keyboard"`: toque a tecla certa no teclado. Campos: `mode` (`one` = uma nota, `chord` = acorde), `pitchClass`, `rangeMidi?`, `markMidi?` e `chord?`.

## Regras
- **Toda resposta errada explica o motivo.** Nas questões de escolha isso vem no `feedback` de cada alternativa; no classificar, no `feedback` de cada item.
- A API **nunca** envia a resposta ao aluno. Peças, pares e itens chegam embaralhados, e ordenar nunca chega na ordem certa.
- Questão sem resposta conta como **erro**.
- Ligar pares: itens com o mesmo texto à direita são intercambiáveis (a correção compara pelo texto).
- Ordenar: o erro aponta o primeiro passo fora de ordem (`firstWrongIndex`).
- **Simulador:** a regra de acerto roda no aparelho. O servidor aceita o resultado e marca `selfReported` (pendência na ADR 0011), por isso ele fica fora da prova.
- **Simuladores prontos na web e no app (2026-12-16):** `excel`, `dialog`, `ordem`, `pose`, `sortg`, `tapw`, `liga` e `crm`. São as atividades das aulas dentro da prática: concluir vale acerto; "Não consegui, seguir sem concluir" vale erro. O `mic_pitch` (microfone) só existe no app.
- **Simulador sem tela** (`saldo`, `juros`, `tap_keyboard`, `build_chord`...): a pessoa só informa se conseguiu. A importação avisa (`simulator.unknown`).
- **Rodada:** a prática do banco com `questionsPerRound` sorteia N questões por vez.

## Telas da aula
- **Texto em partes:** `textParts`. A tela mostra uma parte por vez, nunca tudo de uma vez.
- **Confere rapidinho:** `check`, no mesmo formato de uma questão. É corrigido no app e não vale nota. Sem enunciado, recebe um padrão (por exemplo, "Ligue os pares.").
- **Widget:** `widget {type, ...dados}`. Os tipos estão na tabela abaixo.

Formatos prontos na web e no app desde 2026-12-16. A regra fica em `packages/shared/src/activity.ts` (e `sheet-sim.ts` para a planilha), igual nos dois; as telas só desenham.

| Widget | O que faz | Conclui quando |
|---|---|---|
| `SORTG` | Classificar cada item num grupo | acerta todos |
| `SLOTS` | Montar a frase por partes | acerta todas |
| `POSE`, `PALCO` | Escolher a postura | acerta todas |
| `LIGA` | Ligar cada item ao par | acerta todos |
| `LACUNA` | Completar a frase com as peças | acerta todas |
| `CRM` | Registrar o atendimento e confirmar com o cliente | acerta todos |
| `ETICA4` | As quatro perguntas da decisão ética | acerta todas |
| `MEDIDOR`, `BAT` | Escolhas que sobem ou descem um medidor | termina na meta |
| `KPI` | Atender ligações equilibrando TMA, FCR e nota | os três na meta |
| `CHAT` | Conversa simulada ramificada | chega num final bom |
| `ORDEM` | Colocar os passos em ordem | ordem completa |
| `TAPW` | Marcar palavras da frase (ou onde vem a pausa) | acerta todas as frases |
| `FLIP` | Cartões "antes e depois" | vira todos |
| `STEPS` | Passo a passo revelado um a um | revela todos |
| `RESP` | Respiração 4-4-4 guiada | termina as voltas |
| `REFLECT` | Reflexão aberta. **Reflexão privada do aluno: nunca aparece para o administrador (ADM) da empresa**; o texto não é enviado nem guardado | preenche e junta |
| `KANBAN` | Quadro com limite de tarefas em andamento | tudo em "Feito" |
| `XL` | Planilha interativa com fórmulas, formatos, filtro, gráfico, impressão e arquivo | cumpre os passos |
| `KTAP` (Escola) | Tocar na resposta: figura, número ou palavra, com ou sem quadro | acerta todas as rodadas |
| `KSORT` (Escola) | Separar cada item num grupo (2 a 4 botões) | acerta todos |
| `KLINE` (Escola) | Tocar na ordem; pode ter peça intrusa (`x`) | completa as rodadas |
| `KPAR` (Escola) | Formar pares, começando por qualquer lado; `en: true` = esquerda em inglês | todos os pares |
| `KPICK`, `KSEQ`, `KCMP`, `KADD` (Escola) | Escolher: figura que começa com a letra, o que vem depois na fila, grupo com mais ou menos, conta com figuras | acerta todas as rodadas |
| `KDET`, `KCEL`, `KQUAD` (Escola) | Achar a palavra errada e corrigir; responder a mensagem do celular; completar o balão do quadrinho | acerta todas as rodadas |
| `KSYL` (Escola) | Montar a palavra com sílabas; `x` = sílaba intrusa, `dit` = ditado (ouve em vez de ver a figura) | monta todas |
| `KVOG` (Escola) | Tocar nas cinco vogais para ouvir | toca nas cinco |
| `KHOT`, `KSCENE` (Escola) | Tocar no lugar certo do desenho (corpo, planta, computador, parque) | acha todos |
| `KROBO` (Escola) | Programar o robô: montar os comandos e rodar; desvia de obstáculo (`w`) e pega itens (`get`) | chega à estrela em todas |
| `KPATH` (Escola) | Andar pelo mapa com as setas | chega em todos |
| `KMEM`, `KCOUNT` (Escola) | Jogo da memória; tocar em cada figura para contar e dizer quantas são | todos os pares; todas as rodadas |
| `KDESK` (Escola) | Guardar cada coisa na pasta ou caixa certa | tudo guardado |
| `KTELA` (Escola) | Montar o dia com no máximo `max` telas e uma brincadeira de mexer o corpo | dia equilibrado |
| `KSENHA` (Escola) | Juntar pedaços numa senha forte (8 letras ou mais, maiúscula e minúscula, número e símbolo), sem dado pessoal (`p`) nem sequência fácil (`e`) | senha forte em todas |
| `KPIX` (Escola) | Pintar quadradinhos seguindo o código 0 e 1 | desenha todas |
| `MARK`, `PROP`, `DET` | Tocar na frase certa; montar a proposta de intervenção; investigar as pistas e responder | acerta todas |
| `CIRC`, `CIRC2` | Montar o circuito e acender; comparar série e paralelo com uma lâmpada queimada | acende; testa as duas ligações |
| `PHRASE`, `PRON` (Inglês para adultos) | Tocar em cada frase (ou pronome) e ouvir em inglês; tocar de novo repete. No `PRON`, a tradução só aparece depois do toque | ouve todos |
| `SIM` (só `e_kwh`) | Simulador da conta de luz: potência, tempo e preço, com botões − e + | faz os ajustes pedidos (`moves`) |
| `SIM` (demais) | Simulador de Para a vida: arrasta os controles e vê número, figura e recado mudarem. O ajuste conta ao soltar (ADR 0021) | faz os ajustes pedidos (`moves`) |
| `CENA` | Decide o que o personagem faz e vê a consequência na cena, com o porquê. Errou: volta no tempo e tenta outra (ADR 0021) | acerta todas as decisões |

- **Errou:** a tela explica o motivo e deixa tentar de novo, sem limite.
- **Pular:** a aula tem "Pular atividade", para ninguém ficar preso.
- **Ordem das opções:** o conteúdo traz a certa primeiro; a tela embaralha, sempre do mesmo jeito.
- **Vídeo:** o "confere rapidinho" aparece quando o vídeo termina.
- **Ainda sem tela** ("chega em breve"): `FSEQ`, `EMBREVE`, `FHOT`, `FORD`, `FPICK` e outros de Para a vida, `EXPLORE`, `MODES` e os de Música (`GROOVE`, `KPLAY`...). **Na Escola não falta nenhum** (2026-12-17).
- **Regra dos jogos da Escola:** `packages/shared/src/school-games.ts`; cenas, sílabas e nomes das letras em `school-scenes.ts` (gerado do protótipo).

### Figuras e quadros da Escola (2026-12-17)
- **Figura pela chave:** opções e itens citam o desenho ("gato", "bola@.38" = menor). Os 204 desenhos vêm do protótipo do cliente e ficam em `packages/shared/src/school-art.ts`. Chave sem desenho aparece como texto.
- **Quadro da pergunta:** o `vis` do widget e o `visual` das questões trazem HTML com as classes do protótipo (grade do robô, conta com figuras, dinheiro, gráfico, cartaz). `boardOf` (`board.ts`) transforma em caixas simples, desenhadas igual na web e no app. Vale também quando o visual vem marcado como `SVG`.
- **Cores dos desenhos:** os SVG citam cores que no protótipo ficam soltas na página (`url(#k_R)`). `withDefs` (`svg-defs.ts`) junta as definições a cada desenho; sem isso a figura sai sem cor.
- **Inglês no meio da frase:** `[[red]]` é falado na voz em inglês (`speechParts`) e aparece sem os colchetes na tela (`withoutMarks`).

O widget `VIDEO` é a exceção: a importação o transforma em etapa de vídeo (ver importacao-de-conteudo.md).

Widget fora dessa lista gera aviso: exige desenvolvimento no app.

## Catálogo de metodologias (menu Metodologia, ADR 0013)
- O `methodology` da questão é o `code` de uma metodologia do catálogo do MASTER (tabela `methodologies`).
- Cada metodologia diz quais tipos de questão a desenham (`answerFormats`). Ex.: `classify` aceita `CLASSIFY` (vários itens) e `SINGLE_CHOICE` (uma frase por vez, como no Feedback).
- Situação: **ativa** (oferecida ao Claude), **inativa** (não oferecida; o conteúdo existente continua) ou **em breve** (ainda não existe no app: captura por voz, foto e vídeo).
- A importação confere e só **avisa**: metodologia fora do catálogo, inativa, em breve ou com tipo de questão que ela não usa.
- O aviso "ainda não existe no app (exige desenvolvimento)" ficou só para os **geradores** da prática infinita (`generator.methodology_unknown`): a questão é desenhada pelo tipo, o gerador precisa de código no app.

## Metodologias (geradores da prática infinita)
Na prática, `generators [{methodology, data}]` traz os dados para o app gerar questões sem fim. `questions` traz um banco já gerado, para começar sem gerador.

Metodologias conhecidas:
`adjust_simulator`, `build_sentence`, `calc_number`, `choose_action`, `classify`, `compare_images`, `contraction`, `diagnose_image`, `dialog_choice`, `fill_gap`, `identify_by_function`, `identify_on_image`, `listen_choose`, `match_pairs`, `multiple_choice`, `order_steps`, `situation_choice`, `true_false`.

A descrição de cada uma está no `formats` do `folks-cursos.json` do cliente.

## Cenas nas questões (atendimento e planilha, 2026-12-16)
A questão pode trazer uma **cena** (`scene`): um personagem fala e a pessoa decide o que fazer. Vale para qualquer curso.
| Tipo | Antes de responder | Depois da correção |
|---|---|---|
| `SERVICE` (atendimento) | personagem, rótulo ("Ana · ao telefone") e a fala | a reação do cliente à resposta escolhida, a satisfação (0 a 100) e o porquê; se errou, "O caminho que funciona"; no fim, o princípio |
| `SHEET` (planilha) | personagem, a fala e a planilha do jeito que está | a planilha resolvida ("Veja na planilha") e a legenda |

- **Sigilo:** reações, satisfação, princípio, planilha final e legenda revelam a resposta. A API só os envia na correção da prática (`publicQuestion` × `gradeQuestion`) e **nunca** na prova.
- **Importação:** aceita `serviceScene` e `scene` (com `sheetBefore`/`sheetAfter`/`proofCaption`) do conteúdo do cliente e grava num formato único em `questions.media.scene`. Reação cujo texto não casa com a alternativa gera o aviso `scene.reaction_missing`.
- **Planilha:** `sheetView` (`@folks/shared`) calcula as fórmulas em português (SOMA, MÉDIA, MÁXIMO, MÍNIMO, CONT.VALORES, CONT.NÚM e contas), mostra `#####` quando o número não cabe e desenha destaque, filtro e gráfico. Fórmula fora dessa lista aparece como `#NOME?`.
- **Personagens:** os 9 desenhos do cliente ficam em `packages/shared/src/characters.ts`, com 4 expressões; a expressão vem da satisfação.
- Componentes: `apps/web/src/components/scene.tsx` e `apps/mobile/src/components/scene.tsx`. Teste: `backend/test/e2e/cenas.mjs`.
- Conteúdo importado antes desta data perdeu as cenas: importe de novo (o curso em rascunho, sem progresso, é substituído).
