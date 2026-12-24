# Para a vida: conteúdo completo para o lançamento (24/12/2026)

Esta pasta traz a galáxia **Para a vida** inteira: **20 planetas, 229 trilhas prontas, 1.950 aulas, 30.926 questões** e 36 trilhas "Em breve". Um arquivo por planeta. Conferido com o `packages/content-ingest`: **0 erros** e nenhuma chave repetida.

| Planeta | Arquivo | Trilhas | Aulas | Questões | Em breve |
|---|---|---|---|---|---|
| Astronomia | `folks-content-vida-astronomia.json` | 4 | 21 | 427 | Buracos negros, Vida fora da Terra |
| Casa | `folks-content-vida-casa.json` | 4 | 24 | 319 | Pintar paredes, Costura básica |
| Ciência do dia a dia | `folks-content-vida-ciencia-do-dia-a-dia.json` | 40 | 235 | 3252 | — |
| Convivência | `folks-content-vida-convivencia.json` | 5 | 24 | 422 | Vizinhos e condomínio |
| Corpo humano | `folks-content-vida-corpo-humano.json` | 5 | 35 | 414 | Emoções e ansiedade, Gravidez, Pele |
| Dinheiro | `folks-content-vida-dinheiro.json` | 6 | 25 | 644 | Aposentadoria, Seguros |
| Elétrica | `folks-content-vida-eletrica.json` | 3 | 14 | 315 | Energia solar em casa |
| Fotografia | `folks-content-vida-fotografia.json` | 3 | 15 | 428 | Edição no celular, Retratos |
| Geografia | `folks-content-vida-geografia.json` | 39 | 249 | 3765 | — |
| História | `folks-content-vida-historia.json` | 48 | 448 | 6225 | — |
| Inglês | `folks-content-vida-ingles.json` | 6 | 26 | 1352 | Inglês 7: trabalho, Inglês 8: conversação |
| Introdução às profissões | `folks-content-vida-introducao-as-profissoes.json` | 18 | 569 | 7719 | Enfermagem, Nutrição, Fisioterapia, Design |
| Matemática | `folks-content-vida-matematica.json` | 10 | 42 | 1550 | Geometria, Probabilidade |
| Mecânica | `folks-content-vida-mecanica.json` | 3 | 25 | 175 | Moto básica, Carro elétrico |
| Meu Negócio | `folks-content-vida-meu-negocio.json` | 6 | 23 | 478 | Primeiro funcionário, Vender pela internet |
| Música | `folks-content-vida-musica.json` | 8 | 70 | 1448 | Teclado 2, Ukulele |
| Natureza | `folks-content-vida-natureza.json` | 4 | 26 | 316 | Horta em casa, Oceanos, Aves |
| Português | `folks-content-vida-portugues.json` | 7 | 27 | 944 | Concordância, Redação |
| Tecnologia | `folks-content-vida-tecnologia.json` | 4 | 21 | 322 | Criar um site, Robótica |
| Vida adulta | `folks-content-vida-vida-adulta.json` | 6 | 31 | 411 | Casa própria, Chegada dos filhos |

## Como importar
1. Use **estes** arquivos para Para a vida. Os planetas de Para a vida que estão em `conteudo/folks-content.json` são a versão antiga (os limites do MEI, por exemplo, são os de 2026). As chaves são as mesmas, então reimportar **atualiza** em vez de duplicar.
2. Importe sem publicar, confira no app e publique.
3. Embuta ou hospede a pasta `midia/` (abaixo). Ela não passa pelo importador.

## O que entrou
- **Planetas novos:** Casa, Natureza, Introdução às profissões, História, Geografia e Ciência do dia a dia.
- **Trilhas novas em planetas que já existiam:** Corpo humano (4), Vida adulta (3), Mecânica (2), Tecnologia (2), Astronomia (2), Convivência (2) e Elétrica (1).
- **"Em breve":** são cursos com `status: "COMING_SOON"` e `units: []`, como o esquema já prevê. Na tela do planeta, aparecem embaixo da lista, com o título "Em breve", sem botão.
- **Estrutura das trilhas novas:** módulos → aulas e práticas → revisão do módulo → desafio final → insígnia → tela "Mais aulas em breve". O primeiro módulo é grátis (`isFree: true`).

## Regras do João para o app
- **Som em todo toque**, em qualquer tela, com som de acerto e de erro nas respostas.
- **Sem narração nos exercícios.** Em História, Geografia e Ciência só a explicação pode ser falada, e pelo botão (`narration: "button"`). A ADR 0017 precisa dessa nota.
- A escolha errada mostra a consequência na cena e explica o porquê. Ela nunca só bloqueia.

## Pasta `midia/`
| Arquivo | O que é | Quem usa |
|---|---|---|
| `cenas-<planeta>.json` | `{ chave: "<svg>" }` | widget `CENA` |
| `desenhos-<planeta>.json` | `{ chave: "<svg>" }`. No conteúdo aparece como `d:<chave>` | `FHOT`, `FSEQ`, `FORD`, `FPICK` |
| `simuladores-<planeta>.json` | Todos os resultados já calculados | widget `SIM` |
| `personagens.json` | Nome, descrição e 4 expressões em SVG | `CHAT` e perguntas com personagem |

As fotos e os vídeos de Mecânica, Violão e Corpo humano continuam em `conteudo/prototipo/img` e `vid`.

## O que falta desenhar no app
Os widgets `ORDEM`, `DET`, `MEDIDOR`, `LIGA`, `SORTG`, `FLIP`, `STEPS`, `CHAT`, `SLOTS` e `LACUNA` já existem. Em ordem de impacto, faltam:

| Widget | Vezes | Como funciona |
|---|---|---|
| `SIM` | 440 | **Um componente só resolve todos** (abaixo). |
| `CENA` | 320 | `rounds: [{q, ini, fala, opts: [[texto, chaveDaCena, porquê, 1 ou 0]]}]` e `who`. Mostra a cena `ini`, a fala e as opções embaralhadas. Ao tocar, troca para a cena da opção, com o porquê. Se errou, deixa tentar outra. |
| `FSEQ` | 206 | `steps: [[imagem, texto]]`. Uma imagem por passo, com miniaturas. |
| `EMBREVE` | 169 | Tela final: `t`, `d` e `list`. |
| `FHOT` | 147 | `img`, `hs: [[chave, x%, y%]]`, `parts: {chave: [nome, texto]}`, `need`. |
| `FORD`, `FPICK` | 19 | Ordem e escolha com imagens. |
| `FVID`, `FLAYER`, `ARC`, `NOME`, `GLIFO`, `NIVEIS`, `EXPLORE`, `ORC`, `LAB` | poucos | Ver o protótipo. |
| Instrumentos (`GROOVE`, `KPLAY`, `BUILDC`…) | Música | Os mesmos de antes. |

**Enquanto um widget não existir**, sugiro mostrar título e texto da tela e seguir para a próxima, sem travar a trilha.

### Simuladores com um componente só
O conteúdo traz `widget: {type: "SIM", sim: "<id>", moves: <mínimo de ajustes>}`. Em `simuladores-<planeta>.json`:

```json
{"<id>": {
  "note": "enunciado",
  "controls": [{"key": "g", "label": "Pinga", "values": [0,1,2], "labels": ["uma gota por segundo","gotas rápidas","um fio fino"], "start": 1}],
  "frames": {"1,0": {"big": {"label": "Água perdida", "value": "46 litros", "tone": "ok"}, "html": "<svg…>", "chart": {}, "msg": "…"}}
}}
```
- Cada controle é um slider com as posições de `values`; mostre o texto de `labels`.
- A chave do quadro é a posição de cada controle, na ordem, separada por vírgula.
- `tone`: `ok` verde, `warn` amarelo, `bad` vermelho.
- `sampled: true` marca os 55 simuladores com combinações demais: o slider tem menos posições que no protótipo.
- `chart` aparece em 23 simuladores antigos (Dinheiro, Meu Negócio, Matemática e outros) e descreve um gráfico simples; nos demais, o desenho vem pronto em `html`.
- Nas **questões** `SIMULATOR` dos cursos antigos, a regra de acerto continua no protótipo.

## Correções desta varredura (valem para o app também)
- **Organização financeira:** o simulador da reserva mostrava "R$ NaN", porque dois simuladores tinham o mesmo nome. Agora são `reserva` e `reserva2`.
- **Por que o navio flutua:** uma opção apontava para uma cena que não existia.
- **Meu Negócio:** regras de 2027 da Lei Complementar 238/2026 (MEI até R$ 110 mil em 2027 e R$ 140 mil em 2028, até dois funcionários).
- **Escola:** 83 telas passavam da largura em celular de 360 px. No protótipo, a palavra encolhe até caber no cartão, sem ser partida. Nos JSONs do 5º, 6º e 9º ano, saiu a pontuação dobrada em 29 textos ("FROM??").

## Antes de publicar
- Primeiros socorros, Coração e sangue, Alimentação, Músculos e Segurança elétrica pedem a leitura de um profissional.
- Têm data e pedem revisão anual: Imposto de renda, SUS e INSS, Documentos e gov.br, Comprar carro usado e Meu Negócio.
