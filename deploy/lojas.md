# Publicar o app na App Store e no Google Play

> Checklist do que as lojas pedem e do que já está pronto. App: Expo SDK 58, `apps/mobile`, build pelo EAS.
> Identificadores: iOS `br.com.folks.universo`, Android `br.com.folks.universo`, nome "Universo Folks".

## 0. Testar no celular sem a loja
O perfil `preview` (`apps/mobile/eas.json`) gera um **APK** que se instala por link ou QR code, já apontando para a API de produção. Não precisa de conta no Google Play. Rode em `apps/mobile`:
1. `npx eas-cli init`: cria o projeto na Expo (só na primeira vez).
2. `npx eas-cli build -p android --profile preview`: compila na nuvem e devolve o link. Na primeira vez, aceite que a Expo gere a chave de assinatura.

O perfil `production` gera o AAB, que é o arquivo enviado ao Google Play.

## 1. Bloqueios antes de enviar
| # | O que falta | Por quê |
|---|---|---|
| 1 | **Dados da empresa nos documentos** (`packages/shared/src/legal.ts` → `LEGAL_INFO`): razão social, CNPJ, endereço, e-mail de suporte, e-mail de privacidade, nome do encarregado (DPO) e foro | Termos e Política com colchetes mostram o aviso "Rascunho em revisão". As lojas exigem a política completa |
| 2 | **Revisão jurídica** dos Termos de Uso e da Política de Privacidade | O texto foi montado a partir do que a plataforma faz, mas não é parecer jurídico. Pontos sensíveis: crianças (LGPD art. 14, ECA Digital), escolas e secretarias como controladoras, transferência internacional |
| 3 | **Compra in-app (RevenueCat)** ou **esconder a compra no app nativo** | No iOS e no Android, conteúdo digital só pode ser vendido pela loja. Hoje a aba Premium do app nativo mostra "ativado na versão publicada": a Apple reprova funcionalidade incompleta (diretriz 2.1). Escolha: (a) instalar o `react-native-purchases`, criar os produtos nas lojas e preencher `appleProductId`/`googleProductId`; ou (b) na 1ª versão, esconder a assinatura no app nativo e mostrar só o que a pessoa tem |
| 4 | **Público-alvo e crianças** (decisão do cliente) | O conteúdo da Escola começa no 1º ano (6 anos). Se a loja for informada de que o app é para crianças: no Google, entra no programa "Famílias" (anúncios só certificados, regras de dados mais duras); na Apple, a categoria Kids proíbe links externos e anúncios de terceiros sem portão para os pais. Sugestão: declarar público 13+ para o download direto e atender crianças pelo acesso da escola, com o consentimento pela instituição. Confirmar com o jurídico |
| 5 | **Conta de teste para a revisão** | Apple e Google pedem login funcionando: crie um aluno de demonstração em produção e informe e-mail e senha no envio |

## 2. Já pronto no produto
- **Páginas públicas** (sem login), na web: `/termos`, `/privacidade`, `/excluir-conta`, `/suporte`. Use os endereços de produção da web, por exemplo `https://universo-folks-web.vercel.app/privacidade`.
- **Aceite registrado no cadastro do app:** caixa obrigatória com links para os Termos e a Política. A API grava a versão aceita, o IP e o aparelho na auditoria (`user.terms_accept`).
- **Menores de 12 anos:** o cadastro exige a autorização de um dos pais ou responsável (o app pede; a API recusa sem ela: `guardian_consent_required`).
- **Excluir conta dentro do app** (exigência da Apple desde 2022 e do Google): Ajustes → Excluir minha conta, com a senha. Pela web: `/excluir-conta` (o Google pede essa URL fora do app).
- **Links no app:** Ajustes → Privacidade e termos (Ajuda e suporte, Termos, Política, Excluir conta).
- **Microfone:** texto da permissão em `app.json` ("…o som não é gravado").
- **Criptografia:** `ios.config.usesNonExemptEncryption = false` (só HTTPS), para não precisar de documento de exportação.
- **Login só com e-mail e senha:** não há login social, então "Entrar com a Apple" não é obrigatório.

## 3. App Store Connect
- **URL da Política de Privacidade:** `/privacidade`. **URL de suporte:** `/suporte`.
- **Privacidade do app (as "etiquetas"):** responder conforme a Política:

| Dado | Coletado | Ligado à pessoa | Rastreamento | Uso |
|---|---|---|---|---|
| Nome, e-mail | Sim | Sim | Não | Funcionalidade do app |
| Data de nascimento (outros dados) | Sim | Sim | Não | Funcionalidade (proteções para menores) |
| Histórico de compras | Sim (assinatura) | Sim | Não | Funcionalidade |
| Conteúdo do usuário: respostas e progresso | Sim | Sim | Não | Funcionalidade |
| Identificadores do aparelho | Só com push ligado | Sim | Não | Funcionalidade |
| Áudio (microfone) | Não (processado no aparelho, não sai dele) | — | — | — |
| Localização, contatos, fotos | Não | — | — | — |

- "Rastreamento" é **Não** (sem SDK de anúncio ou analytics de terceiros). Se o AdMob entrar, refazer esta tabela e implementar o pedido de rastreamento (ATT).
- **Classificação etária:** sem violência, sem conteúdo adulto e sem compras de apostas → 4+. Confirmar no questionário.
- **Informações para a revisão:** conta de teste e explicação de que empresas e escolas recebem acesso pela organização.

## 4. Google Play Console
- **Política de privacidade:** `/privacidade`. **Exclusão de conta (URL):** `/excluir-conta`.
- **Segurança dos dados:**
  - coleta: nome, e-mail, data de nascimento, histórico de compras, interações no app (progresso), identificadores do aparelho (push);
  - criptografado em trânsito: sim;
  - a pessoa pode pedir a exclusão: sim, no app e pela URL;
  - compartilhamento com terceiros para publicidade: não. Fornecedores que processam em nosso nome (hospedagem, pagamentos, e-mail) não contam como "compartilhamento" no formulário.
- **Público-alvo e conteúdo:** ver o bloqueio 4.
- **Classificação de conteúdo (IARC):** responder o questionário (educacional, sem violência).
- **Anúncios:** "não contém anúncios" enquanto o AdMob não estiver no app.

## 5. Antes de cada versão nova
- Mudou a coleta de dados ou um fornecedor? Atualize `privacyPolicy()`, suba o `PRIVACY_VERSION` e refaça as etiquetas e o formulário das lojas.
- Mudou os Termos? Suba o `TERMS_VERSION` (o aceite fica registrado por versão).
