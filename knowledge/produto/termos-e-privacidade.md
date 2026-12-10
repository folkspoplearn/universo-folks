# Termos de Uso, Política de Privacidade e lojas

> tags: termos de uso, política de privacidade, lgpd, consentimento, aceite, menores, criança, responsável, excluir conta, lojas, app store, google play, suporte, eca digital

- **Fonte única do texto:** `packages/shared/src/legal.ts` (`termsOfUse()`, `privacyPolicy()`).
  - Os dados da empresa ficam em `LEGAL_INFO`. Enquanto algum campo estiver entre colchetes, as páginas mostram "Rascunho em revisão" (`legalPending()`).
  - O texto descreve o que a plataforma faz de fato (dados, fornecedores, perfis). Mudou a coleta de dados ou um fornecedor? Atualize a Política e suba `PRIVACY_VERSION`. Mudou os Termos? Suba `TERMS_VERSION`.
  - **Precisa de revisão jurídica** antes das lojas (situação em 2026-12-10: rascunho).
- **Páginas públicas na web** (sem login, as lojas exigem): `/termos`, `/privacidade`, `/excluir-conta`, `/suporte`. Os links ficam no rodapé da tela de entrar.
- **Aceite no cadastro do app:** caixa obrigatória com links para os dois documentos.
  - O app manda `acceptedTermsVersion` e `acceptedPrivacyVersion` em `POST /auth/register`.
  - A API grava na auditoria a ação `user.terms_accept`, com as versões, o IP, o aparelho e a autorização do responsável.
  - O campo é opcional na API, para não quebrar app antigo nem PWA em cache.
- **Menores de 12 anos:** o cadastro exige `guardianConsent: true` ("Sou pai, mãe ou responsável e autorizo"). Sem ele, a API responde 400 `guardian_consent_required`. A idade é contada no fuso de São Paulo (`ageOn`).
- **Excluir conta:** no app (Ajustes → Privacidade e termos → Excluir minha conta) e na web (`/excluir-conta`), sempre com a senha. A exclusão anonimiza os dados (ver regras de negócio). Excluir a conta não cancela assinatura feita na loja: o texto avisa.
- **Lojas:** checklist em `deploy/lojas.md`. Bloqueios em aberto: dados da empresa, revisão jurídica, compra in-app (RevenueCat) ou esconder a compra no app nativo, decisão de público-alvo (crianças) e conta de teste para a revisão.
- Teste: `backend/test/e2e/termos-e-menores.mjs`.
