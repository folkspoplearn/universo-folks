# LEIAME · Escola: 1º e 2º ano

Primeira entrega da Escola, série por série. Aqui vão o **1º ano atualizado** (substitui o do PR #2) e o **2º ano completo**, os dois conferidos tema a tema com a coleção "A Conquista" do PNLD 2027.

| Série | Planetas (matérias) |
|---|---|
| 1º ano | `esc-letras` Português (13 unidades), `esc-mat1` Matemática (14), `esc-cie1` Ciências (9), `esc-his1` História (7), `esc-geo1` Geografia (6), `esc-edm1` Educação Digital (4), `esc-ing1` Inglês (4) |
| 2º ano | `esc-lp2` Português (13), `esc-mat2` Matemática (10), `esc-cie2` Ciências (8), `esc-his2` História (6), `esc-geo2` Geografia (9), `esc-edm2` Educação Digital (5), `esc-ing2` Inglês (5) |

**Publicação:** o João vai validar a Escola inteira no fim. Por isso, importe sem publicar: os planetas da Escola só ficam visíveis para os alunos depois da aprovação dele.

**Visual:** `prototipo.html` é o protótipo atual. Os widgets infantis (`KROBO`, `KDESK`, `KCEL`, `KTELA`, `KSENHA`, `KPIX`, `KDET`, `KPAR`, `KQUAD`) e as figuras novas estão lá, para conferência. Os widgets do 1º ano que já existiam estão no LEIAME do PR #2.

## Lote 26 · Escola 2º ano: Língua Portuguesa (25/11/2026)
**Novo planeta "Língua Portuguesa" (galáxia Escola, série 2),** curso "Lendo e escrevendo mais" (`esc-lp-2`), com 5 unidades: CH, LH e NH; R ou RR, S ou SS; Maiúscula e pontuação; Ordem alfabética; Textos do dia a dia (convite, receita, bilhete e lista). Insígnia "Escritor em Treino".
- Mesmo padrão do 1º ano: narração automática, figuras no lugar de leitura e widgets `ktap`, `ksyl`, `ksort` e `kline`.
- 9 desenhos novos no formato KART: chave, folha, ninho, galinha, coelho, carro, cachorro, osso e pássaro.
- Metodologias das práticas: `single_choice` (completar a sílaba, R/RR e S/SS, sinal de pontuação, maiúscula, ordem alfabética e tipo de texto).
**Importador:** 0 erros.

## Lote 27 · Escola 2º ano: Matemática, Ciências, História e Geografia (26/11/2026)
Com isso o 2º ano fica com as 5 matérias. Todas seguem o padrão do 1º ano: narração automática, figuras e uma prática por unidade, com um treino misto no fim.

**Matemática · "Números e contas do dia a dia" (`esc-mat-2`), 6 unidades:**
- Unidades: Números até 1.000; Somar e tirar; Grupos iguais; Dinheiro do dia a dia; Horas e medidas; Tabelas e gráficos.
- Visuais novos, todos em SVG ou HTML gerado no próprio app:
  - placas de 100 com barras de 10;
  - relógio de ponteiros (hora exata e meia hora);
  - grupos iguais;
  - fila de notas e moedas com etiqueta de preço;
  - gráfico de colunas com figuras.
- Metodologias novas nas práticas: `hundreds_tens_ones`, `compare_numbers`, `equal_groups`, `read_clock` e `read_chart`.

**Ciências · "Plantas, bichos e cuidados" (`esc-cie-2`), 5 unidades:**
- Unidades: As plantas (cena de toque com raiz, caule, folha, flor e fruto); Os animais; Do que são as coisas; Cuidado em casa; O Sol, a luz e a sombra.
- O céu com o Sol de manhã, ao meio-dia e à tarde mostra a sombra da árvore mudando de tamanho.

**História · "O tempo e a comunidade" (`esc-his-2`), 4 unidades:** Ontem, hoje e amanhã; O calendário; Memórias e registros; O trabalho na comunidade.

**Geografia · "Lugares e caminhos" (`esc-geo-2`), 5 unidades:**
- Unidades: Meios de transporte; Meios de comunicação; Direita, esquerda, frente e atrás (com o `KPATH`); Campo e cidade; Cuidar da água e do lugar.
- O `ksort` agora aceita 3 caixas (terra, água e ar). A terceira cor é verde.

**18 desenhos novos:** peixe, faca, tomada, remédio, produto de limpeza, planta, planta seca, telefone antigo, celular, carta, foto, televisão, ônibus, barco, avião, bicicleta, prédio e vaca.

**Ajuste geral:** no `kTQ`, as opções só ficam lado a lado quando todas têm até 8 letras. Isso evita a tela rolar para o lado.

**Importador:** 0 erros.

## Lote 38 · Escola: Educação Digital 1º e 2º ano (27/11/2026)
Matéria nova do PNLD 2027 (livro "A Conquista – Educação Digital e Midiática", volume único do 1º e 2º ano). Dois planetas: `esc-edm1` (serie '1') e `esc-edm2` (serie '2').
- **1º ano · "Aventura digital" (`esc-edm-1`):** Tudo no seu lugar (pastas e arquivos); Passo a passo (algoritmo e robô); O computador (partes); Peças e programas (hardware, software e aplicativos).
- **2º ano · "Mundo digital seguro" (`esc-edm-2`):** Tecnologia por toda parte; Telas na medida; Informação e códigos; Senhas e dados pessoais; Navegar com cuidado e respeito.

**Widgets novos (simuladores)** — cada um vem em `widget.type` com os dados da tela:
- `KROBO`: tabuleiro `n×n`, `start`, `goal`, árvores em `w`, frutas em `get`, limite `max`. A criança monta setas e aperta Rodar; o robô anda casa a casa, bate em árvore ou na borda e diz em qual comando errou.
- `KDESK`: área de trabalho (`skin` 'quarto' ou computador). `folders` [ícone, nome], `files` [ícone, pasta, rótulo, frase de acerto]. Toca no arquivo e depois na pasta.
- `KCEL`: celular com mensagem (`from`, `av`, `msg`, `pre`, `o`, `ok`, `fb`, `no`, `say` para a narração sem emoji nem link).
- `KTELA`: monta o dia em 6 espaços (`slots`) com `chips`; no máximo `max` telas e, se `move`, pelo menos uma brincadeira de mexer o corpo.
- `KSENHA`: junta pedaços (`chips`: [texto, 'p' pessoal / 'e' fácil, fala]) e mede a força; aceita só senha forte sem dado pessoal.
- `KPIX`: imagem em código binário (`code` linhas de 0 e 1); a criança pinta e confere, e o app aponta a linha errada.
- `KHOT` ganhou a cena `pc` (monitor, teclado, mouse, gabinete, caixa de som, impressora).

**Importador:** 0 erros.

## Lote 39 · Escola: Português do 2º ano ampliado (27/11/2026)
O curso `esc-lp-2` ("Lendo e escrevendo mais") passou de 5 para 13 unidades, seguindo o livro "A Conquista – Língua Portuguesa 2" (PNLD 2027). Unidades novas: F ou V? P ou B? T ou D?; M antes de P e B, e o H; C, Ç, GU e QU; Sinônimos e antônimos; Aumentativo e diminutivo; Nomes e características; Tipos de frase e diálogo; Quadrinhos e anúncios.

**Widgets novos:**
- `KDET` (detetive das letras): frase em `s` (lista de palavras), índice da palavra errada em `bad`, opções `o` e resposta `ok`. Primeiro a criança acha a palavra, depois escolhe a grafia certa.
- `KPAR` (pares): `pairs` [esquerda, direita]; a coluna da direita é embaralhada. Serve para sinônimos, antônimos e diminutivo.
- `KQUAD` (quadrinhos): painéis `p` com personagens `a`, balão `b` e tipo `t` ('' fala, 'pensa', 'grito'), legenda `n` e onomatopeia `fx`; o painel `blank` fica com o balão vazio para completar com `o`/`ok`.
- `KSORT` agora também aparece com 3 e 4 botões (tipos de balão e tipos de frase).

**Importador:** 0 erros.

## Lote 40 · Escola: 1º e 2º ano completos (27/11/2026)
Comparado tema a tema com a coleção "A Conquista" do PNLD 2027 (Português, Matemática e Ciências/História/Geografia do 1º e do 2º ano). 26 unidades novas:
- **1º Ciências (`esc-cie-1`):** Animais e plantas do jardim; De dia e de noite; Somos todos diferentes (direitos das crianças); Reaproveitar e descartar.
- **1º História (`esc-his-1`):** Os meses e as datas; Crianças de muitos jeitos (indígenas, quilombolas, ribeirinhos).
- **1º Geografia (`esc-geo-1`):** Frutas de cada época.
- **1º Matemática (`esc-mat-1`):** Sólidos geométricos; Primeiro, segundo, terceiro (ordinais e reta); Quanto cabe?; Pode acontecer? (certo, talvez, impossível).
- **1º Português (`esc-letras-1`):** O som pelo nariz (til, M e N); Letras com dois sons (C, G, R); Adivinhas e trava-línguas.
- **2º Matemática (`esc-mat-2`):** Planta e caminhos (malha com o robô); Sólidos e figuras planas; Dividir em partes iguais; Metro, quilo e litro.
- **2º Ciências (`esc-cie-2`):** A vida da planta; Calor e temperatura; Bichos do Brasil (doméstico/silvestre, ambientes, extinção).
- **2º História (`esc-his-2`):** Objetos e documentos; Modos de vida (ribeirinhos, caiçaras, Tukano).
- **2º Geografia (`esc-geo-2`):** Vendo de cima (planta e maquete); Trânsito e placas; Endereço e serviços; Água, esgoto e solo.

`KROBO` ganhou `wk` (figura do obstáculo, ex.: 'cadeira'). Figuras novas no protótipo: esfera, cone, cilindro, coruja, morcego, galo, onça, arara, jacaré, mico-leão-dourado, termômetro, régua, balança, jarra, semente, broto, placas, certidão, oca e peteca.

**Importador:** 0 erros.


## Lote 62 · Escola: Inglês do 1º ao 5º ano (15/12/2026)
Matéria nova nos anos iniciais. É a Língua Inglesa do PNLD 2027, de escolha opcional pelas redes. São cinco planetas, um por série: `esc-ing1` a `esc-ing5`.
- **1º ano · "Hello, English!" (`esc-ing-1`):** Hello!; Colors; Numbers 1 to 10; Animals.
- **2º ano · "English is fun" (`esc-ing-2`):** My body; Toys; Food; The sky; Shapes.
- **3º ano · "English around me" (`esc-ing-3`):** At school; Clothes and colors; Numbers 11 to 20; My house; Farm and zoo.
- **4º ano · "My English day" (`esc-ing-4`):** Days and months; I like…; Transport; Places in town.
- **5º ano · "English in action" (`esc-ing-5`):** My day; Can you…?; The weather; Where is it? (in, on, near); Nice to meet you.

**Voz em dois idiomas.** Nos campos de narração (`say` das aulas e das práticas, e `fb` do `KTAP`), o trecho entre `[[ ]]` é inglês e deve ser falado com voz en-US, um pouco mais devagar. O resto é falado em pt-BR. Exemplo: `Vermelho em inglês é [[red]].` São duas falas em sequência, sem cortar uma na outra. Os colchetes nunca aparecem na tela.

**Widgets e metodologias.**
- `KPAR` ganhou `en: true`: as palavras do lado esquerdo são faladas em inglês.
- Figuras novas: as cores (`cor_red`, `cor_blue` etc.).
- Metodologias de prática: `listen_pick_picture` (escuta a palavra e toca na figura), `read_pick_picture` (lê a palavra e toca na figura), `translate_word`, `listen_number` e `english_phrase`.

**Importador:** 0 erros.
