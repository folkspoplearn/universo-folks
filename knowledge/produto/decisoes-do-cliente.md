# Decisões do cliente (registro datado)

> tags: decisões, cliente, histórico, regras | fonte: conversas com o cliente e protótipo

Toda decisão do cliente entra aqui com data. Quando uma decisão contradiz o arquitetura.md ou o protótipo, **vale a mais recente**.

| Data | Decisão | Impacto |
|---|---|---|
| 2026-11-09 | Stack: Node.js + TypeScript + PostgreSQL. | NestJS + Prisma na API. |
| 2026-11-09 | O protótipo do cliente é a base de **regras, telas e conteúdo**; o código back-end dele não é usado. | Catálogo real em `content/catalog.json`; ver `knowledge/prototipo/`. |
| 2026-11-09 | **Uma pessoa só pode estar em uma empresa.** | ADR 0003; garantido no banco (`one_company_key`). |
| 2026-11-09 | Gateway de pagamento: **Asaas** (conta em análise). | ADR 0006; Premium web + contratos B2B. |
| 2026-11-09 | Integração com o **Vimeo** já. | Token, pastas, ligar vídeos às lições, embed restrito. |
| 2026-11-09 | O MASTER parametriza por empresa a **quantidade limite de colaboradores e de administradores** (cotas separadas). | ADR 0004. |
| 2026-11-09 | Reconstruir com uma **estrutura de desenvolvimento assistido por IA** (agentes, skills, harness, RAG, feedback). | Este repositório. |
| 2026-11-09 | **Conexão do Claude com a plataforma: só para o MASTER, e só para criar e editar conteúdo** (planeta, cursos, trilhas). O MASTER conecta o Claude à plataforma web e pede pelo chat. | ADR 0007: MCP remoto com OAuth (conector do claude.ai), escopo restrito a conteúdo, sem relatórios nem dados de pessoas/financeiro. |

| 2026-11-10 | Primeiro lote real do Claude do cliente (`folks-content.json`: Dinheiro, Fotografia, Inglês, Mecânica e Feedback). Ele segue o `folks.content/v1` com campos a mais: 6 tipos de questão novos, widgets de aula, confere rapidinho, texto em partes, imagens, áudio, tempo, metodologia e geradores com dados. | ADR 0011; `knowledge/produto/tipos-de-questao-e-widgets.md`. |
| 2026-11-10 | Planeta `FREEMIUM`: parte grátis, parte Premium, definido por `isFree` na unidade (as 2 primeiras de cada curso). | Planeta `FREE` + unidade `accessTier` FREE/PREMIUM. |
| 2026-11-10 | Curso com progresso que precisa de trilha nova: **arquivar o antigo e criar o novo** (aplicado ao Fundamentos do Feedback). | O curso arquivado sai do casamento da importação; matrículas, progresso e certificados ficam. |
| 2026-11-10 | Reflexão (widget `REFLECT`) é **privada do aluno**: nunca aparece para o ADM da empresa. | Armazenamento ainda não existe (pendência na ADR 0011). |

| 2026-11-11 | **App mobile em React Native com Expo** (não Capacitor). Stack da web a nosso critério. | ADR 0012: web em Next.js, app em Expo e núcleo `@folks/shared`. O app é a área de estudo; os painéis do MASTER e da empresa ficam na web. |
| 2026-11-13 | **Planos do aluno por galáxia**: Básico (só cursos gratuitos), Premium (gratuito + Para a vida + Para o trabalho) e Premium Plus (todas as galáxias). O MASTER acrescenta galáxias a cada plano. | ADR 0014; regras-de-negocio §4.1; menu Planos. Empresas seguem pelo contrato. Preço do Premium Plus ainda não definido. |
| 2026-11-13 | Criar planeta pode partir de uma **pasta do Vimeo com subpastas**: pasta = planeta, subpasta = curso (módulo), vídeo = unidade. | importacao-de-conteudo.md; MCP `vimeo_folder_tree` e `get_vimeo_transcript`. |
| 2026-11-13 | O MASTER precisa **organizar os vídeos** para corrigir equívocos do Claude na criação. | Tela Conteúdo › planeta › Organizar vídeos; API `/master/content/planets/:id/video-board`; MCP `review_planet_videos` / `organize_planet_videos`. |
| 2026-11-13 | Cursos "Para a vida" de **violão** (e, no futuro, canto e fotografia) usam **som em vez de vídeo**: notas e tons (grave/agudo), prática de ouvido e prática com **microfone** (tocar ou cantar a nota). | ADR 0015; aula de som (`audioDemos`), `listen_choose`, `mic_pitch` / `play_or_sing_note`, geradores `pitch`…`sing`; modelo de trilha `som-e-pratica`. Fotografia com câmera ainda em breve. |
| 2026-11-16 | **Primeiro deploy no Supabase (banco) e na Vercel (API e web)**, plano Hobby da Vercel por enquanto. | ADR 0016; guia `deploy/vercel-supabase.md`. Limitações: 4,5 MB por requisição, SCORM só com Supabase Storage, cron 1x/dia. VPS com Docker (`deploy/README.md`) fica para depois. |
| 2026-11-18 | **Narração em voz alta na Escola**: lê a tela, a pergunta e o retorno. No 1º ano lê sozinha; nos outros anos, pelo botão de alto-falante. Recomendações do cliente: voz do aparelho em pt-BR para textos que mudam, voz neural pré-gerada para textos fixos, tocar no silencioso do iPhone, não usar a voz do navegador em WebView, botão para repetir, opção para desligar e parar ao avançar. Privacidade: só fala, não grava. | ADR 0017. Voz do aparelho agora; voz neural depois (precisa de provedor pago e Supabase Storage; menos de US$ 1 para a Escola atual). Export do cliente corrigido na importação (403 falas pt marcadas en-US). |
| 2026-11-18 | **PWA do app por enquanto**: o app roda pelo navegador e pode ser instalado na tela inicial até a publicação nas lojas, que vem em breve. | ADR 0018. Export web do próprio app Expo (projeto 3 da Vercel, raiz `apps/mobile`), com service worker e convite para instalar (Android: botão; iPhone: Compartilhar → Adicionar à Tela de Início). Sem compras nas lojas nem push no PWA. |
| 2026-11-18 | **Premium pelo Asaas**: testar primeiro no sandbox. Formas de pagamento: Pix, cartão e boleto (o aluno escolhe na fatura). Ciclos mensal e anual para Premium e Premium Plus, com preço definido depois pelo MASTER no menu Planos. | ADR 0019. Web e PWA pagam pelo Asaas; o app das lojas, pela RevenueCat. Troca para plano maior: a antiga é cancelada quando a nova é paga. Descer de plano: cancelar antes. |
| 2026-11-26 | **Escola (particular, estadual e municipal)** com quatro acessos: administrador da escola (cria contas e gerencia tudo), professor (suas matérias e seus alunos, relatório e tarefas), aluno e responsável (autorizações legais e acompanhamento do filho, o mesmo acesso da criança avulsa). No B2G, a secretaria vê todas as escolas. Várias turmas por série. Tarefa como lição de casa ou estudo, com prazo ou em aberto, e cobrança pelo app. Virada de ano com um botão e exceção para quem repete. O aluno tem login próprio e não perde o histórico ao mudar de escola. Pagamento por licença de usuário. Escola sem anúncio nem compra. | ADR 0020. Login sem e-mail em aberto (cliente com o Kewen). |
| 2026-12-24 | **Para a vida completa** (PR #19, lista aprovada pelo João): 20 planetas, 229 trilhas e 36 "Em breve". Regras do João para o app: **som em todo toque**, com som de acerto e de erro; **sem narração nos exercícios** (em História, Geografia e Ciência só a explicação pode ser falada, pelo botão); a escolha errada mostra a consequência e o porquê, nunca só bloqueia. | ADR 0021 e ADR 0017. Conteúdo no repositório, **ainda não importado**. Som de acerto e erro já nas cenas; som em todo toque nas demais telas: pendente. Trilhas de saúde e segurança elétrica pedem leitura de um profissional antes de publicar. |

- **Layout (2026-12-18):** o cliente mandou o kit de layout do protótipo (HTML + CSS + prints de 18 telas). Web e app seguem esse kit à risca; a Escola vai usar o novo modelo de aula (telas 07 a 11) depois da aprovação do João. Detalhes em `front-end-telas.md`.

- **Explicação falada antes de responder (2026-12-18):** em **todas as séries da Escola** (1º ano ao médio), a explicação de cada tela da aula é **lida em voz alta sozinha** antes da pergunta. O aluno ouve o que vai precisar saber e só então responde. O cliente reforçou que é isso que diferencia o app do Duolingo: ensinar antes de exercitar. Isso substitui a regra de 2026-11-18 ("só o 1º ano lê sozinho"). Detalhes na ADR 0017.
  - O conteúdo da Escola vem com `narration: "auto"` em todos os cursos.
  - 474 telas que pediam resposta sem ter explicado nada antes ganharam uma explicação curta no `text`, antes da instrução.
  - Palavras em inglês no texto vão entre `[[ ]]`: são lidas com voz em inglês, e os colchetes nunca aparecem na tela (`withoutMarks`).
  - **Atividade em espera:** enquanto a explicação toca (e enquanto o texto ainda aparece em partes), a atividade fica apagada e sem toque, com um aviso "Ouça a explicação · Pular". Com a narração desligada nos Ajustes ou sem voz no aparelho, não há espera.
  - O botão de alto-falante repete a explicação e a pergunta da tela.

- **Uma trilha por assunto na Escola (2026-12-21):** cada matéria (planeta) de cada série tem **uma trilha por assunto**, não uma trilha única para a matéria toda. O objetivo do cliente é medir o progresso por assunto e deixar o aluno estudar um assunto específico.
  - Cada trilha tem de 2 a 5 unidades, com desafio final, insígnia e progresso próprios.
  - Hoje são 337 trilhas nos 99 planetas.
  - Chave das trilhas: `<planeta>.<slug do assunto>`.
  - Professor: pode passar a matéria inteira ou só um assunto (curso do planeta, ADR 0020).
  - Lista completa em `conteudo/escola/LEIAME-trilhas-por-assunto.md`.
  - Regra para conteúdo novo da Escola: sempre dividir por assunto.

- **A prática só cobra o que a aula explicou (2026-12-22):** o cliente pegou uma prática de "Fontes históricas" perguntando sobre os hebreus. A causa era um banco de perguntas dividido entre várias unidades. Regra para todo conteúdo da Escola:
  - cada pergunta pertence a **uma unidade**, e a resposta dela precisa ter sido explicada nas telas dessa unidade;
  - revisão e desafio final só usam perguntas de unidades anteriores **da mesma trilha**;
  - a aula termina com a tela "Antes de praticar", falada, quando a prática cobra algo além das telas anteriores;
  - a rodada não repete pergunta quando há outras disponíveis.
- **Escola liberada para o APK de teste (2026-12-22):** o cliente considerou o **formato** da Escola validado e quer a Escola inteira no APK. Algumas pessoas vão testar o formato e validar o **conteúdo**. Isso substitui o "importar sem publicar" da Escola para o ambiente de teste. A abertura ao público depende do retorno dessas pessoas.
- **Unidades grátis da Escola abertas a quem não assina (2026-12-22, decisão do responsável pela plataforma):** os planetas da Escola continuam Premium (Premium Plus). A trilha que **começa** com unidade `isFree` fica com acesso `FREE`, e as unidades `isFree: false` continuam `PREMIUM`. Foram 145 de 337 trilhas e 291 unidades. As unidades grátis que vêm depois de uma Premium não abrem, porque o aluno avança em ordem (19 casos). Para abri-las, o conteúdo precisa pôr as unidades grátis no começo da trilha.

## Herdado do protótipo (aceito)
- Plano grátis: unidades 1 e 2 de cada curso; 1 rodada/dia de prática infinita (12 exercícios); 1 jam/dia.
- Anúncio com recompensa só para **adultos**, nunca no meio da lição, nunca em empresa nem no Premium.
- Premium nas lojas via **RevenueCat**.
- Engajamento = pessoa que fez pelo menos uma atividade no dia (fuso de São Paulo).
- Nota mínima da prova final: padrão **80%**, configurável por empresa.

## Em aberto (perguntar ao cliente)
- Suspender automaticamente uma empresa com boleto vencido há N dias?
- Preços e product ids dos planos Premium e Premium Plus.
- B2G: o básico está na ADR 0020 (secretaria vê as escolas). Falta o processo de contratação pública (licitação, contrato) e o login de aluno sem e-mail.
- URLs do Vimeo dos vídeos do Feedback (serão ligadas pela pasta quando houver token).
- Regra de acerto de cada simulador (`saldo`, `juros`, `reserva`, câmera...) para corrigir no servidor.
