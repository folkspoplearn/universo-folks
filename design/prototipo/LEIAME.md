# Universo Folks · layout do protótipo (HTML + CSS)

Kit para levar o visual do protótipo para o projeto real (`apps/web` e `apps/mobile`). É o mesmo protótipo que o João valida (a versão com a Escola completa e o piloto de aulas). Ele só foi separado em arquivos.

## O que tem aqui

| Pasta / arquivo | O que é |
|---|---|
| `estilos/universo-folks.css` | **Todo o CSS do protótipo** (cerca de 150 KB), na ordem original. Os 10 blocos `<style>` do arquivo único foram juntados e cada bloco está marcado com um comentário. |
| `estilos/tokens.css` | Só o `:root`: as cores e a fonte. São os mesmos valores de `packages/shared` (tokens de design). |
| `prototipo/index.html` + `prototipo/app.js` | O protótipo inteiro, funcionando, com o CSS separado. Para abrir: sirva a pasta `design/prototipo/` (por exemplo, `npx serve design/prototipo`) e entre em `/prototipo/`. Ele precisa de internet para a fonte e para o three.js do fundo 3D. |
| `telas/*.html` | **O HTML pronto de 18 telas**, como o protótipo gera, mas sem JavaScript. Cada arquivo usa o mesmo CSS. Dá para abrir direto no navegador e copiar a estrutura para os componentes. |
| `telas/*.png` | O print de cada tela (420 px de largura), para comparar com o que for implementado. |

### As 18 telas

01 boas-vindas · 02 início · 03 início, aba Escola (séries) · 04 planeta · 05 busca de cursos · 06 trilha · 07 aula: explicação em partes · 08 aula: "Confere rapidinho" (pergunta de por quê) · 09 aula: cartões "Para guardar" · 10 aula: caso para investigar (pistas) · 11 aula: passo a passo · 12 prática (questão com tempo) · 13 resultado · 14 aula concluída · 15 jornada (sequência de dias) · 16 hangar (trajes do astronauta) · 17 Premium · 18 ajustes

As telas 07 a 11 são do **piloto do novo modelo de aula** (Química da 3ª série). É o formato que vai valer para toda a Escola depois da aprovação do João.

## Como o layout funciona

**Base.** O app é uma coluna de celular por cima de uma cena 3D. A cena é o `<canvas id="space">`, feito com three.js r149; nos HTMLs estáticos ela não aparece, só o fundo escuro. Todo o conteúdo fica em `<div id="ui">`. Fonte: Plus Jakarta Sans, pesos 500 a 800.

**Tokens** (`:root`): `--bg`, `--ink`, `--muted`, `--dim`, `--glass`, `--glass2`, `--line`, `--line2`, `--amber`, `--green`, `--red`, `--blue`, `--purple`, `--pink`, `--gold`, além das variantes `-d` dos botões.

**Cor de cada planeta.** Cada tela de planeta, trilha, aula e prática começa com:

```html
<div class="tint" style="--th:#COR1;--th2:#COR4"></div>
<div class="wrap themed">…</div>
```

`--th` e `--th2` vêm de `cols[0]` e `cols[3]` de cada tema (`THEMES` no `app.js`). O CSS de `.tint` e `.themed` usa essas duas variáveis para tingir o fundo e os destaques. Para trocar a cor da tela, basta trocar esses dois valores.

**Peças principais**

| Peça | Classes |
|---|---|
| Estrutura | `.wrap`, `.wrap.themed`, `.card`, `.btn` (e `.btn.green`), `.back`, `.sub`, `.eyebrow` |
| Topo e navegação | `.hud`, `.logo`, `.stats`, `.tab` (barra inferior: Início, Cursos, Hangar, Premium, Ajustes) |
| Astronauta guia | `.guide` + `.bubble` (balão de fala). O desenho é `.astro` com as partes `.a-head`, `.a-visor`, `.a-armL`… e o humor muda pelas classes de animação |
| Início | `.goal` (meta do dia), `.cont` (continuar), `.explorer`, `.seg`/`.seg3` (Para a vida · Para o trabalho · Para a escola), `.pstage`/`.pl` (planetas) |
| Trilha | `.thero`/`.chero` (cabeçalho), `.unit` (bloco da unidade), `.trail` + `.node` (`.open`, `.cur`, `.start`), `.sticker` |
| Aula | `.phead` + `.track` (barra de progresso), `.card.slide`, `.ptxt` (texto que aparece em partes) + `.pdots2`, `.keq` (fórmula ou destaque), `.sdots` (telas da aula), `.nav2` (Voltar / Continuar) |
| Atividades da aula | `.vw` (área da atividade), `.flpl`/`.flp` (cartões), `.detl`/`.detp`/`.detq` (caso com pistas), `.stpl` (passo a passo), `.vwchk` + `.vwwhy.ok`/`.vwwhy.no` ("Confere rapidinho" e o porquê de cada erro), `.opt` (alternativa: `.right`, `.wrong`) |
| Figuras das atividades | `svg.kart` (viewBox 100×100), `.kgrp` (grupo de figuras para contar). Os gradientes `#k_R`, `#k_G`… ficam num `<svg><defs>` escondido, que cada HTML já traz |
| Prática | `.qtitle`, `.timer` (`.tt`, `.tb`), `.opts` + `.opt` |
| Resultado | `.winhero`, `.wtitle`, `.wxp`, `.kpis` + `.kpi` |

## Onde cada coisa está no `app.js`

O HTML de cada tela é gerado por uma função. Os números de linha abaixo são do `prototipo/app.js` deste kit.

| Função | Linha | Tela |
|---|---|---|
| `render()` | 16045 | escolhe a tela pelo `V.screen` |
| `welcome()` | 15988 | boas-vindas |
| `home()` | 15511 | início |
| `theme()` | 15534 | planeta |
| `courses()` | 15548 | busca de cursos |
| `course()` | 15559 | trilha |
| `aula()` | 15605 | aula (telas, atividade e "Confere rapidinho") |
| `vwCheck()` | 15580 | o "Confere rapidinho" |
| `lesson()` | 15673 | prática |
| `result()`, `win()`, `streak()` | 15714, 15727, 15729 | fim da prática e da aula |
| `paywall()`, `hangar()`, `config()` | 15752, 15774, 15786 | Premium, hangar, ajustes |
| `hud()`, `astro()`, `tint` | 15456, 15384, 15463 | topo, astronauta, cor do planeta |
| `narrTela()`, `narrHook()`, `ouvLock()` | 3430, 3435, 3433 | narração da Escola: explicação antes da pergunta e atividade em espera ("Ouça a explicação · Pular") |
| `kTok` | 3662 | texto ou figura nas atividades (classes `ktxt`, `kt-m`, `kt-s`, `kt-xs`, `kt-xxs` pelo tamanho do texto) |
| `IC` | 42 | ícones (SVG inline) |
| `VW` | 446 | todas as atividades das aulas (cada uma tem `view`, `act` e `done`) |
| `KART` / `KIMG` | 3458 / 3472 | figuras SVG das atividades |

## Observações

- O CSS é o do protótipo, sem limpeza. Algumas regras servem a telas que o app real não vai ter, como o painel da empresa e o estúdio de ritmo. Vale importar inteiro e enxugar depois.
- Os HTMLs das telas são fotografias do estado. Botões têm `data-act` e `data-v`, que eram os gatilhos do protótipo; no app real, eles viram os handlers do React.
- **Escola, 2026-12-18:** a explicação de cada tela é falada antes da pergunta, em todas as séries, e a atividade espera a fala terminar (`.vw.ouvindo` + botão `.ouvchip` "Ouça a explicação · Pular"). Textos das atividades nunca quebram palavra no meio e mudam de tamanho conforme o comprimento (`.knum.ktxt` + `kt-*`). Regras na ADR 0017.
- Acessibilidade que já existe e vale manter: `aria-label` nos botões de ícone, `role="img"` nas figuras e o botão de narração (`.narrbtn`).
