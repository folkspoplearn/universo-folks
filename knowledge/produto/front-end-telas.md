# Front-end: o que existe em cada perfil (web e app)

> tags: front-end, telas, web, app, mobile, master, administrador da empresa, colaborador, aluno, login, trocar perfil, painel, trilha, prática | ver ADR 0012

## Entrada
- `/entrar`: e-mail e senha. Quem tem mais de um perfil (Master + Individual, ou empresa + Individual) vai para `/contexto`.
- `/contexto` ("Entrar como"): Master, cada empresa (como admin ou colaborador) e Individual. A troca é feita pela API (`/auth/switch-context`). Dá para voltar a ela pelo menu do usuário.
- Sair revoga o refresh token no servidor.
- **Telas básicas de conta na web (2026-12-16):**
  - `/esqueci-senha`: pede o link de nova senha (a resposta não revela se o e-mail tem conta).
  - `/nova-senha?token=` e `/convite?token=`: abertas pelos e-mails da API; criam a senha e já entram. Sem `RESEND_API_KEY` na API, **nenhum e-mail sai**.
  - `/cadastro`: conta grátis, com as mesmas regras do app (idade, aceite, responsável, código da empresa).
  - `/conta` ("Minha conta e senha" no menu do usuário, todos os perfis): nome, trocar senha, entrar na empresa pelo código, sair e excluir.
- **Prova e certificado (web e app, 2026-12-16):**
  - Prova: `/estudar/curso/<id>/prova` na web e `/prova/<id>` no app. Regras antes de começar, uma questão por vez com Anterior/Pular, revisão antes de enviar, cronômetro pela hora do servidor e resultado. Na web, recarregar a página não perde as respostas (ficam na aba).
  - Meus certificados: `/estudar/certificados` na web e `/certificados` no app (Ajustes › Conquistas). Ver, PDF em A4 paisagem e link público de validação.
  - Prova gerada no aparelho (`GENERATED`) ainda não tem tela: aparece como "Em breve".
  - Teste: `backend/test/e2e/prova-e-certificado.mjs`.
- **Todo campo de senha tem o botão de mostrar/ocultar:** `PasswordInput` na web e `PasswordField` no app. Não usar `<input type="password">` direto.
- Trocar a senha encerra todas as sessões na API; a web e o app entram de novo sozinhos, no mesmo perfil.
- Teste: `backend/test/e2e/conta-na-web.mjs`.

## Web (`apps/web`)
### MASTER (`/master`) — gestão de toda a plataforma
| Menu | O que faz |
|---|---|
| Visão geral | Empresas, pessoas, engajamento, MRR/ARR, receita por mês, público, aprendizagem, planetas mais estudados; relatório geral em CSV |
| Empresas | Lista com filtros e uso das cotas; **cadastro** (dados, cotas de colaboradores e de administradores, primeiro admin por convite). Detalhe com abas: Painel, Pessoas, Departamentos, Planetas, Trilhas, Engajamento, Cotas e regras (cotas, nota, tentativas, fluxo, contrato, Premium incluído), Financeiro (assinaturas, contrato no Asaas, pagamentos manuais) e Dados (editar, novo código, suspender/reativar, encerrar) |
| Pessoas e alunos | Todos/B2C/Premium com busca; detalhe com vínculos, cursos, certificados, assinaturas e pagamentos; desativar/reativar acesso; conceder Premium |
| Conteúdo | Planetas (filtros, situação, criar/editar) e categorias; árvore do planeta: cursos (editar, modelo de trilha com o selo segue/foge, publicar, arquivar/excluir), unidades (título, acesso, cor), etapas (título, XP, link do Vimeo, questões por rodada) e questões com a resposta certa, prova final. **Organizar vídeos** (botão no planeta): quadro do planeta inteiro com a pasta do Vimeo e as subpastas ao lado; aponta equívocos (sem vídeo, repetido, de outro módulo, fora de ordem, não usado); trocar vídeo pela pasta, permutar entre etapas (inclusive de cursos diferentes), reordenar unidades e etapas, corrigir títulos. Tudo fica pendente até "Salvar" (uma transação) e avisa quando a etapa já tem alunos com progresso |
| Metodologia | Catálogo das práticas (mito ou verdade, múltipla escolha, ligar pares… e captura por voz, foto e vídeo como "em breve"): resposta do aluno, orientação para o Claude, tempo padrão, situação (ativa, inativa, em breve) e uso em questões. Criar, editar, desativar; excluir só as criadas pelo MASTER e sem uso (ADR 0013) |
| Personalização de trilha | Modelos de estrutura da trilha (cada unidade: etapas em ordem com mín/máx; unidade final própria; nº de unidades; desafio final; metodologias permitidas), com prévia ao vivo. O curso escolhe o modelo em Conteúdo e mostra se segue ou foge dele (ADR 0013) |
| Importações | Enviar arquivos ou colar texto/JSON, prompt de conversão para o Claude, prévia (criar/atualizar/conflito), problemas, editar o JSON normalizado, gravar (rascunho ou publicado), descartar |
| Vídeos (Vimeo) | Status da conexão, pastas, ligar pasta a curso (prévia e aplicar), sincronizar |
| Certificados | Modelos (HTML) com prévia, padrão por tipo, revogar certificado |
| Planos | Básico, Premium e Premium Plus em cartões: o que cada um libera (gratuito + galáxias, acrescentar/tirar galáxia com um clique), preços ligados, assinaturas ativas e comparativo. Editor: nome, descrição, galáxias, "todas as galáxias", plano de quem não assina, ativo; excluir só sem preços (ADR 0014) |
| Financeiro | Por empresa (MRR, recebido, pendente), pagamentos e preços (criar/editar; cada preço do aluno aponta para um plano) |
| Masters | Criar e remover Masters (não remove a si mesmo) |
| Integração Claude | Tokens do conector MCP (gerar, mostrar uma vez, revogar) e como conectar |
| Configurações | Padrões de empresa, plano grátis, XP, anti-pulo, e-mail de suporte |

### Administrador da empresa (`/empresa`)
| Menu | O que faz |
|---|---|
| Visão geral | Licenças, ativos, nunca acessaram, trilhas obrigatórias, por departamento, cursos liberados, ranking |
| Pessoas | Filtros (setor, papel, situação); **convidar**, **importar planilha** (nome; e-mail; setor; cargo), editar papel/setores/cargo/acesso, reenviar convite, remover, **lembrete por e-mail** para selecionados, cursos de cada pessoa |
| Departamentos | Criar, editar (com setor pai), remover |
| Planetas liberados | Liberar para todos ou por setor, bloquear |
| Trilhas obrigatórias | Criar/editar (curso ou planeta; empresa, setor ou pessoa; obrigatória; início, prazo, prioridade), reordenar, remover |
| Engajamento e relatórios | Engajamento semanal/mensal e relatório CSV para Excel |
| Regras da empresa | Nota mínima, tentativas, espera, fluxo sequencial; cotas e código (só leitura) |

O MASTER vê tudo isso dentro do detalhe de cada empresa (mesmos componentes, `components/company/*`).

### Colaborador e aluno (`/estudar`)
Início, cursos, planeta, trilha, **vídeo do Vimeo**, aula em telas e prática com todos os tipos de questão (corrigida no servidor), Hangar, Premium (ou Empresa), Ajustes e boas-vindas. Desde 2026-12-18 usa o **CSS do protótipo de verdade**: `apps/web/scripts/build-proto-css.mjs` gera `src/app/estudar/proto.css` (tudo prefixado com `.uf`, importado só no layout de `/estudar`), e as telas usam as mesmas classes de `telas/*.html` (`components/proto/`). Em tela de 960 px ou mais, as abas viram a lateral com a logo.

## App (`apps/mobile`)
> **PWA (ADR 0018):** enquanto não está nas lojas, o mesmo app roda como PWA na Vercel (`expo export -p web`).
> - Instala na tela inicial, abre em tela cheia e abre offline (sem a API).
> - Cartão "Instale o Universo Folks" na tela de entrar e no Início: no Android, botão Instalar; no iPhone, Compartilhar → Adicionar à Tela de Início.
> - Na web, a sessão fica no `localStorage` e não cai ao fechar o app.
> - Sem compras nas lojas nem push.
- **Layout do protótipo (kit `universo-folks-layout`, 2026-12-18):** o cliente mandou o layout em HTML + CSS (18 telas com print). O app segue esse kit à risca; a web `/estudar` também. As peças:
  - `src/components/proto.tsx` (app): topo `.hud` (logo, jornada, XP, Premium ou a marca da empresa), cartões de vidro `.card`, botões `.btn` (âmbar, verde, vidro, pequeno), `.seg`/`.seg3`, `.chip`, `.tag`, `.bar`, `.back`, `.tint` (brilho na cor do planeta), cabeçalho colorido `.thero`/`.chero`, planeta com astronauta `.part`;
  - `src/components/lesson-ui.tsx` (app): topo da aula `.phead` (X, barra verde, alto-falante âmbar), `.sdots`, `.pdots2`, `.nav2`, vitória `.winhero`, `.kpis` e a jornada (`streak()`);
  - `src/components/tab-bar.tsx` (app): `nav.tabs` com os ícones coloridos; planeta e trilha mostram a barra com a aba de origem acesa (Início ou Cursos);
  - no `@folks/shared` (web e app): `PROTO_ICONS`, `planetSvg` (planeta 2D), `protoShade`, `astroSvg` (astronauta), `nodeIconSvg`/`orbSvg`, `slideVisual` (visual das telas da aula: `svg.vis`, `.vcap`, `.vchips`, `.keq`) e as séries da Escola (`SERIES`, `planetSerie`, `planetName`).
  - **Início:** astronauta com "E aí, Nome, beleza?", jornada e meta do dia, "Continue estudando" (ou "Comece por aqui · grátis"), "Explore os planetas" com Para a vida · Para o trabalho · Para a escola e um planeta por vez (setas, pontinhos, arrastar). Em Para a escola, primeiro a **série** (anos iniciais, finais e médio), tirada do nome do planeta ("· 3º ano", "· 3ª série").
  - **Aula:** só a parte atual do texto (com pontinhos), o visual da tela, a atividade e o "Confere rapidinho" no lugar do texto; Voltar e Continuar; "Concluir aula" verde. Depois, "Aula concluída!" com o XP subindo e, na primeira etapa do dia, a tela da **jornada** (semana com os dias estudados).
  - **Prática:** pergunta grande, astronauta, **cronômetro** (barra verde até 10 s = bônus de rapidez da API: 10 XP + 5; depois laranja, 10 XP) e alternativas `.opt`. Resultado com "Lição concluída!", XP, precisão e jornada; "Ver as respostas" mostra a correção.
  - **Boas-vindas** (`/boas-vindas`, 4 passos: apresentação, nome, meta diária e por onde começar): abre uma vez por pessoa no aparelho, só para quem ainda não estudou nada.
  - **Prática infinita:** o cartão aparece na trilha como no protótipo, mas ainda não tem tela; desligado até a primeira aula e, depois, avisa "Em breve".
  - **Fundo espacial animado** em todas as telas (nebulosas, estrelas em paralaxe, cometa; parado com "reduzir movimento"). O protótipo usa three.js (3D); o app usa o desenho 2D do próprio protótipo para os planetas.
- **Entrada no app:**
  - **Entrar:** e-mail e senha, com o **botão de mostrar/ocultar a senha** (olho). O mesmo campo é usado em todas as senhas do app.
  - **Esqueci minha senha** (`/esqueci-senha`): pede o link por e-mail; a senha nova é criada na web.
  - **Criar conta grátis** (`/cadastro`): nome, e-mail, data de nascimento (DD/MM/AAAA, obrigatória: define menor de idade) e senha; código da empresa opcional ("Tenho um código da minha empresa"). Chama `POST /auth/register` e já entra logado: sem código, como aluno **B2C no plano Básico**; com código, como colaborador da empresa.
- **Abas (como no protótipo):** Início, Cursos, **Hangar**, **Empresa** (só colaborador) ou **Premium** (só aluno B2C) e **Ajustes**.
  - **Hangar** (personalização do astronauta): traje, detalhes, viseira, cabeça e costas (`GET /me/hangar`, `PUT /me/hangar/:itemId`). Item liberado por nível (cada 200 XP) ou exclusivo Premium; tocar num bloqueado explica o que falta. A roupa escolhida aparece no **astronauta de todas as telas** (`outfitOf` no `@folks/shared`); o figurino do planeta (cabeça, costas, objeto) continua por cima.
  - **Empresa:** empresa, situação (Em dia, Atrasado…), áreas, trilhas obrigatórias com progresso e prazo (tocar abre o curso) e ranking das áreas (`GET /me/company`).
  - **Premium:** plano atual, benefícios e os planos de acesso do menu Planos do MASTER (Básico, Premium, Premium Plus) com as galáxias e os preços ativos (`GET /billing/tiers`, público). Preço zerado ou sem preço ativo aparece como "Preço em breve". **Na web/PWA, a assinatura é pelo Asaas** (ADR 0019): escolher o ciclo, informar o CPF e ir para a fatura (Pix, cartão ou boleto). Ao voltar, o cartão "Pagamento pendente" confere sozinho a cada 15 s e tem "Abrir a fatura", "Já paguei" e "Cancelar". Também há troca para plano maior ("Mudar para Premium Plus") e "Cancelar assinatura". **No app das lojas**, a compra é pelas lojas (RevenueCat, `src/lib/purchases.ts`); enquanto o SDK e as chaves não estão configurados, "Assinar" e "Restaurar compras" explicam que a assinatura chega na versão publicada. Quem está na empresa não vê o Premium.
  - **Ajustes:** perfil (como quer ser chamado), Experiência (efeitos sonoros, cronômetro, **narração em voz alta**, **reduzir animações**, meta diária 20/50/100/150 XP, lembrete e horário), Empresa (entrar com código, só para quem não tem empresa), trocar perfil, Conta (trocar senha, assinatura, sair). "Reduzir animações" para o fundo, o astronauta e a trilha, assim como o "reduzir movimento" do aparelho (`useStill`).
  - **Narração em voz alta** (cursos da Escola, ADR 0017): voz do aparelho em pt-BR (`expo-speech`), botão 🔊 Ouvir/Parar na tela da aula e na pergunta. No curso `auto` (toda a Escola), a explicação é falada antes da pergunta e a atividade espera, apagada e sem toque, com "Ouça a explicação · Pular" (app e web; `useExplanation`). Lê sozinho a tela (`say` ou título + cada parte do texto), a pergunta (`say` ou enunciado) e o resultado da rodada. A fala para quando a pessoa avança, toca outro som ou sai da tela, e toca mesmo no silencioso do iPhone. Desligada nos Ajustes, nem o automático fala (`useNarrator`, `useAutoSpeak`).
- **Som e microfone (ADR 0015):**
  - **Aula de som:** telas com botões "Ouvir" (notas, acordes e tons sintetizados no aparelho, sem internet, ou arquivo de áudio); selo "🎧 AULA DE SOM".
  - **Ouça e responda:** a questão toca o som sozinha e tem "Ouvir de novo"; a voz do aparelho (TTS) também toca.
  - **Microfone:** questão `mic_pitch` mostra a nota pedida, "Ouvir como deve soar" (o microfone pausa enquanto toca), "Ligar o microfone" e o afinador com ponteiro (grave ↔ agudo, em cents), "Segure afinado" e o tempo. Violão confere a oitava; voz aceita qualquer oitava. Nada é gravado. Sem permissão, a tela explica como liberar.
  - **Prática gerada:** treino de ouvido e microfone gerado no aparelho (cada rodada é nova), com acerto/erro, explicação e som de acerto (respeita "Efeitos sonoros"); no fim envia acertos/total e oferece "Próxima etapa" e "Treinar de novo".
- **Planeta e trilha:** Tocar numa etapa liberada (ou em "Continuar") abre a etapa: **vídeo do Vimeo** (WebView com o player oficial), **aula em telas** e **prática** (mesmos tipos de questão da web). Ao concluir, "Próxima etapa" segue a trilha.
- **MASTER e ADMIN:** tela "o painel fica na web", com a opção de estudar como Individual (ou na empresa).

## Comportamentos comuns (web e app)
- **Servidor fora do ar não derruba a sessão.** Se a renovação falha por rede, a tela mostra "Sem conexão com o servidor" com "Tentar de novo" e nova tentativa automática a cada 5 s; só 401 na renovação manda para o login.
- **Editar e apagar um campo limpa o valor no banco** (vai `null` ou texto vazio, não é omitido). Ao criar, campo vazio é omitido.
- **Vídeo (web e app):** só a reprodução contínua conta (arrastar a barra não conta; `createWatchTracker` no `@folks/shared`). O progresso vai para `POST /learning/lessons/:id/video-progress` a cada 10 s, na pausa e no fim; a API aplica o anti-pulo e conclui ao atingir `minWatchPct` (90%). Rever um vídeo já concluído conta engajamento uma vez (no fim), sem XP.
- **Visual das questões (web e app):** `parseVisual` (`@folks/shared`) transforma o visual em dados: SVG, imagem, frase com lacuna (`gapln`/`gapb`), diálogo (`dlgq` com `dlgctx` e `dlgb them/me`) ou texto. O HTML do conteúdo nunca é injetado na tela (só o SVG, na web).
- **Datas sem hora** (prazo, contrato) são mostradas e enviadas como dia, sem fuso (`fmt.dateOnly` / `fmt.dayToIso`).

## Ainda não feito (próximas entregas)
- **Web e app:** desafio final (certificação). **App:** prática gerada de tabuada e porcentagem (a de música e microfone já existe). **Web:** toca o som das questões ("Ouvir"); aula de som, microfone e prática gerada ainda não.
- **App:** fotografia com câmera (metodologia `photo_capture`) ainda em breve.
- **Ambos:** os widgets do Empresarial e os simuladores da prática funcionam (2026-12-16). Na Escola, todas as atividades funcionam desde 2026-12-17. Os widgets de Música e os sliders (`EXPLORE` e os `SIM` fora da conta de luz) mostram "chega em breve". Lista em `tipos-de-questao-e-widgets.md`.
- **Ambos:** widgets de Música e de sliders, simuladores desses cursos e prática infinita com geradores.
- **App:** compra do Premium nas lojas: falta instalar o `react-native-purchases`, criar os produtos na App Store e no Google Play, preencher `appleProductId`/`googleProductId` nos preços e gerar um build de desenvolvimento (o Expo Go não faz compra). Hangar e Premium ainda não existem na web.
- **Contas:** "esqueci minha senha", aceitar convite e nova senha (o cadastro grátis já existe no app). Hoje o e-mail de convite aponta para `APP_URL/convite` (padrão `localhost:5173`, da v0) e a web não tem `/convite` nem `/nova-senha`: quem é convidado não consegue concluir o cadastro pela web nova.
- **Gestão:** editor de texto das telas e questões no painel (hoje o conteúdo vem do Claude/importação), "ver como" empresa/colaborador, B2G detalhado.
- **Arte:** planetas e astronauta em SVG, como no protótipo (hoje é uma aproximação).
