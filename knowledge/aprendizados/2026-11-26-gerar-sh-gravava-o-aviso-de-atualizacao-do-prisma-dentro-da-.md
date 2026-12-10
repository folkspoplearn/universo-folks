# gerar.sh gravava o aviso de atualização do Prisma dentro da migração

> tags: aprendizado, prisma, migração, gerar.sh, harness | origem: incidente | data: 2026-11-26

## Regra
Saída de ferramenta que vira arquivo (SQL, JSON) nunca mistura stderr; conferir o arquivo gerado antes de aplicar

## Contexto
Gerar migração com skills/migracao-prisma-segura/gerar.sh quando o Prisma tem versão nova disponível

## O que estava errado
Capturar stdout e stderr juntos (2>&1) do prisma migrate diff: a caixa 'Update available' (┌│└) entrou no migration.sql e a migração falhou com erro de sintaxe

## O que é correto
Separar o stderr num arquivo, usar PRISMA_HIDE_UPDATE_MESSAGE=1 e filtrar linhas de caixa; migração que falhou e nada aplicou: corrigir o arquivo e marcar com migrate resolve --rolled-back antes de reaplicar
