# Teste de tempo precisa usar a latência medida em produção

> tags: aprendizado, vercel, supabase, latencia, importacao, timeout | origem: incidente | data: 2026-12-16

## Regra
Antes de prometer que uma gravação cabe no tempo da função, meça a demora real de uma consulta em produção e teste com ela; nada de uma ida ao banco por linha

## Contexto
Importação do Empresarial dividida em 7 partes depois de simular 1 ms de rede

## O que estava errado
Simular 1 ms de atraso e concluir que dividir o arquivo resolvia: em produção a parte 1 ficou presa em Gravando

## O que é correto
Medir antes (/health com banco contra uma rota sem banco), simular com a mesma demora e gravar em lotes
