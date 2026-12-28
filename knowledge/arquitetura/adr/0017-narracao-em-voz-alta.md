# ADR 0017 — Narração em voz alta nos cursos da Escola

> tags: adr, narração, narrador, voz, fala, tts, text-to-speech, expo-speech, pt-BR, escola, 1º ano, alfabetização, say, narr, narration, speakAfterAnswer, alto-falante, acessibilidade, voz neural, polly, azure, google tts | status: aceita | data: 2026-11-18

## Contexto
Nos cursos da aba **Escola**, um narrador lê em voz alta a tela, a pergunta e o retorno. No 1º ano isso é essencial, porque a criança ainda não lê. Nos outros anos, só lê quando a pessoa toca no alto-falante. As recomendações do cliente estão em 2026-11-18, em `decisoes-do-cliente`:
- voz do aparelho em pt-BR para textos que mudam;
- voz neural pré-gerada para textos fixos;
- tocar no silencioso do iPhone;
- não usar a voz do navegador em WebView;
- botão para repetir, opção para desligar, e parar a fala ao avançar.

O export do protótipo (`folks-content.json`, lotes 15 a 17) não segue o próprio LEIAME:
- **403 falas em português** vieram como `speakAfterAnswer` com `lang: "en-US"`. Seriam lidas com voz de inglês e só depois da resposta.
- Não há `narr: "auto"`, `slide.say` nem `question.say`. Só as rodadas dos widgets têm `say`/`fb`.

## Decisão
- **Formato (`folks.content/v1`):**
  - `say` na tela: lido ao abrir. Sem ele, lê título + texto.
  - `say` na questão: lido **antes** de responder. Sem ele, lê o enunciado.
  - `narration: "auto" | "button"` no curso.
  - `grade` no planeta: `1`–`9` ou `m1`–`m3`.
  - `speakAfterAnswer` fica só para a frase em outro idioma falada **depois** da resposta (inglês).
- **Importação (adaptador tolerante):**
  - Em planeta `para-a-escola`, todo `speakAfterAnswer` com lang `en*` e texto em português (`looksPortuguese`) vira `say` em pt-BR.
  - O relatório avisa a correção (`narration.lang_fixed`).
  - Curso da Escola sem `narration`: o 1º ano (`grade: 1`) fica `auto` e as outras séries ficam `button`.
  - Apelidos aceitos: `narr`, `narracao`, `falar`, `fala`.
- **Banco:** `courses.narration` (texto, nulo = sem narração) e `user_preferences.narration` (padrão ligado), na migração `narracao_em_voz_alta`. O `say` da questão fica em `media.say`, e o da tela no JSON da aula.
- **API:**
  - `GET /learning/lessons/:id` traz `narration`;
  - as questões trazem `say`;
  - `PATCH /me/preferences {narration}`;
  - painel e MCP aceitam `narration` no curso e `say` na tela.
- **App:**
  - Voz do aparelho em pt-BR pelo `expo-speech` (Android TextToSpeech, iOS AVSpeechSynthesizer), nunca o `speechSynthesis` de WebView.
  - No Android, o app escolhe a voz pelo nome (`pickVoice`): pt-BR, depois outro português. O `expo-speech` não aceita idioma com região e cairia no idioma do celular. Sem voz em português, não fala.
  - Modo de áudio "toca no silencioso".
  - Uma fala por vez: avançar, tocar outro som ou sair da tela para a fala anterior.
  - Botão 🔊 Ouvir/Parar na tela e na pergunta.
  - No `auto`, lê sozinho:
    - a tela: o `say` ou o título + cada parte do texto conforme aparece;
    - a pergunta;
    - o resultado da rodada.
  - Chave "Narração em voz alta" nos Ajustes: desligada, nem o automático fala.
- **Regras do texto em um lugar só:** `@folks/shared/narration` (`slideSpeech`, `questionSpeech`, `feedbackSpeech`, `speakable`, `narrationFor`).

## Alternativas descartadas
- **Voz neural pré-gerada já agora:** exige conta paga num provedor e o Supabase Storage, que ainda não está ligado (ADR 0016). Fica para depois. O formato atual já serve: basta acrescentar a URL do áudio por hash do texto.
- **Ler a resposta a cada pergunta na prática do banco:** a correção é feita no servidor, no fim da rodada (ADR 0011). O app lê o resultado da rodada.
- **Corrigir o en-US em qualquer categoria:** fora da Escola, o `speakAfterAnswer` em inglês é intencional (cursos de inglês).

## Consequências
- Os 4 cursos da Escola do lote atual entram com narração. Os 2 do 1º ano ficam automáticos.
- **Atividades da Escola (2026-12-17):** todas as atividades `K*` falam a pergunta de cada rodada (automático no 1º ano, botão nos demais) e o retorno de cada toque. A primeira pergunta entra na mesma fala da tela, para uma não cortar a outra.
- **Atualização 2026-12-18 (layout do protótipo):** a web `/estudar` passou a ter a narração também (voz do navegador em pt-BR, `apps/web/src/lib/narrator.ts`), com o alto-falante âmbar no topo da aula e da prática, as mesmas regras do app (`auto`/`button` e a preferência do aluno).
- Antes disso, a web não tinha narração (só o app). Exceção: no ditado (`KSYL` com `dit`) e nas vogais (`KVOG`) e nas frases e pronomes do Inglês (`PHRASE`, `PRON`), em que ouvir é a própria atividade, o toque fala pela voz do navegador (`apps/web/src/lib/speak.ts`). Sem voz disponível (ou com a narração desligada no app), o ditado mostra a figura.
- **`PHRASE` e `PRON` falam sempre em inglês ao toque**, na web e no app, mesmo com a narração desligada ou em curso sem narração: ouvir é a atividade.
- A voz depende do aparelho: varia entre celulares e, sem voz pt-BR instalada, pode não sair som.
- **Custo estimado da voz neural** (US$ 16 por milhão de caracteres, uma vez por frase, com cache por hash):
  - Escola atual: cerca de 57 mil caracteres, menos de US$ 1;
  - catálogo inteiro: cerca de 600 mil caracteres, cerca de US$ 10.

- **Atualização 2026-12-18 (decisão do cliente: explicação antes de responder):**
  - **Toda a Escola fica `auto`**, não só o 1º ano. O export passa a trazer `narration: "auto"` em todos os cursos da Escola. O padrão do importador para curso da Escola sem `narration` deve passar a ser `auto` em qualquer série.
  - **Ordem da fala ao abrir uma tela de aula:** primeiro `slideSpeech` (título + a parte do texto que aparece), depois a pergunta da primeira rodada (`questionSpeech`/`say` do widget). Quando a pergunta repete uma frase do texto, a frase não é lida duas vezes. Nas rodadas seguintes, só a pergunta. Nas partes seguintes do texto, só a parte nova.
  - **Atividade em espera enquanto a explicação toca:** a área do widget fica apagada e sem toque (no protótipo, `.vw.ouvindo`), com um botão "Ouça a explicação · Pular" acima dela. Ela libera quando a fala termina (no app, o `onDone` do `expo-speech`), quando o aluno toca em Pular ou, como garantia, depois de um tempo estimado pelo tamanho do texto. Enquanto o texto ainda está em partes, a atividade também espera. Narração desligada, sem voz pt-BR ou aula já concluída: não há espera.
  - O balão do astronauta diz "Primeiro, escute a explicação." enquanto a atividade espera.
  - Referência: protótipo em `design/prototipo/` (funções `narrTela`, `narrHook` e `ouvLock`).

- **Implementado em 2026-12-19 (app e web):**
  - `screenSpeech` e `speechGuardMs` em `@folks/shared/narration`: ordem da fala, frase repetida e tempo de garantia.
  - `useExplanation` no narrador de cada plataforma: diz se a atividade espera e como pular. A atividade em espera aparece apagada também enquanto o texto está em partes.
  - Pular também para a fala. Aula já concluída não espera.
  - Na web, as atividades passam a falar as rodadas seguintes e o retorno de cada toque, como no app. Se nada começar a tocar em 4 s (voz bloqueada pelo navegador), a atividade libera.
  - O importador usa `auto` em toda a Escola. Curso já importado como `button` só muda quando for importado de novo.

- **2026-12-24 (regra do João para Para a vida):** os exercícios não têm narração. Em História, Geografia e Ciência do dia a dia, só a explicação pode ser falada, e pelo botão (`narration: "button"`). As cenas e os simuladores não falam.

## Pendências
- Escolher o provedor da voz neural e criar o gerador com cache por hash, depois do Supabase Storage.
- Narração nos widgets do 1º ano, quando forem implementados.
- Pedir ao cliente para corrigir o export: `say` em vez de `speakAfterAnswer` em en-US, `narr`, e as figuras das opções (`h`/`pic`, que vieram só com texto).
