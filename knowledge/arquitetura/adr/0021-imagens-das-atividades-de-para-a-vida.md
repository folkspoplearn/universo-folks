# ADR 0021 — Cenas e simuladores de Para a vida entregues pela API

> tags: adr, para a vida, cena, simulador, SIM, CENA, widget, svg, webview, lesson-media, midia, imagem, animação, atividade | status: aceita | data: 2026-12-24

## Contexto
- A PR #19 trouxe Para a vida completa. As telas com `SIM` (440) e `CENA` (320) usam imagens prontas que não vêm na aula: 437 simuladores (45 MB) e 1.307 cenas (8,6 MB), em `conteudo/vida/midia/`.
- É grande demais para embutir no app ou gravar em cada aula. Comprimido, o total fica em cerca de 5 MB, e o maior simulador, em menos de 500 KB.
- As figuras têm animação e filtros que o `react-native-svg` não desenha.

## Decisão
- **A API entrega as imagens, só as da tela aberta** (`backend/src/lesson-media`):
  - `GET /lesson-media/scenes?ids=a,b` devolve `{ id: svg }`, até 40 por pedido;
  - `GET /lesson-media/simulators/:id` devolve os controles e todos os resultados já calculados.
- **Precisa de login, mas não confere o plano.** São figuras iguais para todos, sem dado de pessoa ou empresa. A aula continua protegida pelo plano.
- **O build prepara os arquivos** (`backend/scripts/lesson-media.mjs`): lê `conteudo/vida/midia` e grava comprimido em `backend/midia/` (fora do git). Imagem nova entra pelo repositório e vai ao ar no próximo deploy da API.
- **Figura com código é recusada no build:** só passam as marcações conhecidas, sem script, sem evento (`on...`) e sem endereço externo. O teste da API também confere se toda cena e todo simulador das aulas têm imagem.
- **A regra fica em `@folks/shared/lesson-media`**, igual na web e no app:
  - `CENA`: escolher muda a cena e mostra o porquê. Errou: "Voltar no tempo e tentar de novo". Conclui ao acertar a última decisão.
  - `SIM`: o resultado acompanha o arraste, e o ajuste só conta ao soltar. Conclui com o número de ajustes pedido (`moves`).
- **Desenho:** web e PWA colocam a figura na página. No celular ela roda num WebView sem acesso à internet, que troca de quadro sem recarregar.
- O `e_kwh` (conta de luz, Escola) continua com a tela própria.

## Alternativas descartadas
- **Gravar no banco ou na aula:** a aula chegaria a 2,5 MB.
- **Embutir no app:** 54 MB a mais, e cada correção de imagem exigiria nova versão nas lojas.
- **Supabase Storage:** mais um serviço para configurar, sem ganho para 5 MB que mudam junto com o conteúdo.

## Consequências
- O app instalado precisa de uma versão nova para mostrar essas atividades. A web e o PWA recebem no deploy.
- A figura fica guardada no aparelho por 1 hora; uma correção pode demorar esse tempo para aparecer.
- As questões `SIMULATOR` da prática (448 em Para a vida) continuam sem tela: a regra de acerto só existe no protótipo.
