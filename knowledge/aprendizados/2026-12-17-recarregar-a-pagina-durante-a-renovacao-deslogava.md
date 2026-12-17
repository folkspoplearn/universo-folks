# Recarregar a página durante a renovação deslogava

> tags: aprendizado, sessão, refresh, login, segurança | origem: teste | data: 2026-12-17

## Regra
Credencial rotativa só invalida a anterior depois de emitir a nova, com tolerância curta que não se renova e que sair ou trocar a senha encerra

## Contexto
Refresh token rotativo na API, com banco lento em produção

## O que estava errado
Revogar o refresh token antes de emitir o novo: se a resposta se perdia (recarregar a página) ou a emissão falhava, o navegador ficava só com um token morto

## O que é correto
Emitir o novo primeiro e deixar o antigo vencer em 60 s, sem marcar revokedAt, para que sair e trocar a senha continuem derrubando o antigo
