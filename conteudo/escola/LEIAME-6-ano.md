# LEIAME · Escola: 6º ano

Importe **sem publicar**: o João valida a Escola inteira no fim.

**Base:** BNCC do 6º ano, seguindo a ordem de conteúdos das coleções do **PNLD 2024** (anos finais), como a A Conquista (FTD). Os livros completos dos anos finais não estão abertos ao público; quando o João conseguir os PDFs, as unidades serão conferidas com eles, como foi feito do 1º ao 5º ano.

As unidades que já existiam foram mantidas, e as novas entraram entre elas. Os formatos e widgets são os mesmos dos anos anteriores (veja o LEIAME do PR #5). São **7 planetas**.

| Planeta | Unidades | O que entrou |
|---|---|---|
| `esc-lp6` Português | 15 (eram 5) | Flexões de substantivo e adjetivo; tempos e modos verbais; sujeito e predicado; contos e lendas (narrador e estrutura da narrativa); discurso direto e indireto; acentuação e parônimos; poema (rima, aliteração, assonância); variação linguística e preconceito linguístico; notícia (lide e manchete); carta de reclamação e abaixo-assinado |
| `esc-mat6` Matemática | 15 (eram 6) | Sistemas de numeração (até bilhões, sistema egípcio); potências e raízes; critérios de divisibilidade e MMC; frações (de quantidade, simplificação, equivalência); porcentagem; triângulos e quadriláteros; prismas, pirâmides e relação de Euler; medidas, área e volume; probabilidade e gráficos |
| `esc-cie6` Ciências | 11 (eram 5) | Níveis de organização; sistema nervoso e visão (miopia, hipermetropia, ato reflexo); saúde do sistema nervoso (sono, álcool, cigarro, automedicação); misturas homogêneas e heterogêneas e transformações químicas; materiais sintéticos; forma da Terra, rotação e estações |
| `esc-his6` História | 11 (eram 5) | Tempo histórico (a.C./d.C., séculos); primeiros povos da América (Luzia, Serra da Capivara, sambaquis); Mesopotâmia e Egito; reinos africanos de Cuxe e Axum; Bizâncio e o mundo islâmico; vida no feudo e mulheres na Idade Média |
| `esc-geo6` Geografia | 13 (eram 5) | Paisagem e lugar; cartografia (escala, pontos colaterais); estações e fusos horários; placas tectônicas; solos e erosão; a água no mundo e bacias; atmosfera e efeito estufa; campo, cidade e ambiente |
| `esc-ing6` Inglês | 9 (eram 4) | Classroom language; possessives (my, your, his, her, ’s); my house (there is, there are); present continuous; present simple (he/she + s) |
| `esc-edm6` Educação Digital (novo) | 5 | Pela BNCC Computação (complemento à BNCC, 2022), já que o PNLD 2024 não tem livro de Educação Digital nos anos finais: hardware e software (entrada, saída, sistema operacional); tipos de dados, bits e bytes; variáveis, repetição e seleção (se… então… senão); decomposição, padrões e abstração; senhas fortes, pegada digital, cyberbullying, direito autoral e LGPD |

## Correção no conversor
Em algumas perguntas em português de matérias que não são Inglês, a narração estava marcada como `speakAfterAnswer` com `lang: en-US`. Neste JSON isso foi corrigido: fora do Inglês, a narração vem sempre em `say` (pt-BR). O importador já corrigia isso sozinho (aviso `narration.lang_fixed`), então os anos anteriores não precisam ser reenviados.

**Importador (`content-ingest` da `main`):** 0 erros. Avisos são os mesmos tipos dos PRs anteriores (`widget.unknown` dos widgets infantis, `narration.default`, `default.planet_tier`, `generator.methodology_unknown`).
