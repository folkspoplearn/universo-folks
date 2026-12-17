# Figuras da Escola saíam sem cor e desmontadas

> tags: aprendizado, escola, svg, importação, visual, protótipo | origem: teste | data: 2026-12-17

## Regra
Conteúdo exportado de um protótipo só está pronto quando visto na tela: conferir dependências externas do SVG (url(#...), classes CSS) antes de dizer que funciona

## Contexto
Questões da Escola importadas sem nenhum erro, com visual SVG vindo do protótipo do cliente

## O que estava errado
Confiar que 0 erros na importação significa que a questão aparece certa: 1.539 desenhos citavam cores que só existiam na página do protótipo e 1.508 visuais marcados como SVG eram HTML com classes do protótipo

## O que é correto
Abrir amostras reais na tela e comparar com o protótipo; juntar as definições ao desenho (withDefs) e transformar o HTML em caixas (boardOf)
