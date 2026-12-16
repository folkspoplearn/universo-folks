# Telas básicas de conta faltavam na web

> tags: aprendizado, login, senha, convite, cadastro, web | origem: usuario | data: 2026-12-16

## Regra
Entrada só está pronta com o básico completo: mostrar senha, esqueci a senha, criar conta, aceitar convite, trocar senha, sair e página 404. Todo link enviado por e-mail precisa ter um teste que abre a página

## Contexto
Login, recuperação de senha e convite da web (apps/web) antes de considerar a entrada pronta

## O que estava errado
Campo de senha sem botão de mostrar, sem 'Esqueci minha senha', sem cadastro nem troca de senha, e os e-mails de convite e nova senha apontavam para páginas que davam 404

## O que é correto
PasswordInput em todo campo de senha; telas /esqueci-senha, /nova-senha, /convite, /cadastro e /conta; teste e2e que abre cada link enviado por e-mail
