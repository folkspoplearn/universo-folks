"use strict";
/**
 * Termos de Uso e Política de Privacidade do Universo Folks (web, PWA e app das lojas).
 * Fonte única: a web publica em /termos e /privacidade; o app abre essas páginas e registra o aceite no cadastro.
 *
 * ATENÇÃO: rascunho preparado a partir do que a plataforma realmente faz (dados, fornecedores, perfis).
 * Precisa de revisão jurídica antes de ir às lojas. Os campos entre colchetes em LEGAL_INFO
 * são dados da empresa a preencher; enquanto houver algum, as páginas mostram o aviso de rascunho.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEGAL_PATHS = exports.LEGAL_UPDATED_AT = exports.PRIVACY_VERSION = exports.TERMS_VERSION = exports.LEGAL_INFO = void 0;
exports.legalPending = legalPending;
exports.termsOfUse = termsOfUse;
exports.privacyPolicy = privacyPolicy;
/** Dados da empresa responsável (controladora). Preencher antes de publicar nas lojas. */
exports.LEGAL_INFO = {
    product: 'Universo Folks',
    company: '[RAZÃO SOCIAL DA EMPRESA]',
    brand: 'Folks Poplearning',
    cnpj: '[CNPJ]',
    address: '[ENDEREÇO COMPLETO, CIDADE/UF, CEP]',
    supportEmail: '[E-MAIL DE SUPORTE]',
    privacyEmail: '[E-MAIL DE PRIVACIDADE]',
    dpoName: '[NOME DO ENCARREGADO PELO TRATAMENTO DE DADOS]',
    forum: '[CIDADE/UF DO FORO]',
};
/** Versão vigente. Mudou o texto de forma relevante: suba a versão (o aceite é registrado por versão). */
exports.TERMS_VERSION = '2026-12-10';
exports.PRIVACY_VERSION = '2026-12-10';
exports.LEGAL_UPDATED_AT = '10 de dezembro de 2026';
exports.LEGAL_PATHS = { terms: '/termos', privacy: '/privacidade', deleteAccount: '/excluir-conta', support: '/suporte' };
/** Campos ainda não preenchidos (com colchetes). Vazio = pronto para publicar. */
function legalPending() {
    return Object.entries(exports.LEGAL_INFO).filter(([, v]) => /^\[.*\]$/.test(v)).map(([k]) => k);
}
const I = exports.LEGAL_INFO;
const who = () => `${I.company} (${I.brand}), inscrita no CNPJ ${I.cnpj}, com sede em ${I.address}`;
// ------------------------------------------------------------------ Termos de Uso
function termsOfUse() {
    return {
        title: 'Termos de Uso',
        version: exports.TERMS_VERSION,
        updatedAt: exports.LEGAL_UPDATED_AT,
        intro: `Estes Termos regem o uso do ${I.product}, plataforma de ensino oferecida por ${who()} ("Folks", "nós"). Ao criar uma conta ou usar a plataforma, no site, no aplicativo ou no app instalado pelo navegador, você concorda com estes Termos e com a Política de Privacidade.`,
        sections: [
            {
                title: '1. O que é o Universo Folks',
                blocks: [
                    { p: 'Uma plataforma de ensino gamificada: cada tema é um planeta, com cursos em lições curtas, vídeos, práticas, pontos de experiência (XP), dias seguidos de estudo, insígnias e certificados.' },
                    { p: 'O conteúdo é criado e mantido pela Folks. Ele tem caráter educativo e não substitui orientação profissional individual (por exemplo, jurídica, financeira, médica ou de segurança elétrica e mecânica).' },
                ],
            },
            {
                title: '2. Quem pode usar e tipos de conta',
                blocks: [
                    { list: [
                            'Aluno individual: cria a própria conta e estuda por conta própria, no plano grátis ou em um plano pago.',
                            'Colaborador de empresa ou aluno de instituição de ensino: recebe o acesso da organização contratante (empresa, escola ou secretaria de educação), que define o que fica liberado e acompanha o progresso.',
                            'Administradores da organização: gerenciam as pessoas, os conteúdos liberados e os relatórios da própria organização.',
                        ] },
                    { p: 'Uma pessoa pode estar vinculada a apenas uma organização por vez. Ao sair dela, a conta continua no modo individual.' },
                    { p: 'Menores de 18 anos só podem usar a plataforma com a autorização dos pais ou responsáveis, ou pelo acesso dado pela instituição de ensino, que responde pelo consentimento dos responsáveis nos termos do contrato com a Folks. Menores não veem anúncios.' },
                ],
            },
            {
                title: '3. Sua conta',
                blocks: [
                    { list: [
                            'Informe dados verdadeiros, inclusive a data de nascimento, que define as proteções aplicadas a menores.',
                            'Guarde sua senha. Você é responsável pelo que for feito com a sua conta. Se suspeitar de uso indevido, troque a senha e fale com o suporte.',
                            'A conta é pessoal e não pode ser compartilhada, vendida ou cedida.',
                        ] },
                ],
            },
            {
                title: '4. Planos, pagamentos e cancelamento',
                blocks: [
                    { p: 'O plano grátis dá acesso ao conteúdo marcado como gratuito, com limites diários de prática. Os planos pagos (por exemplo, Premium e Premium Plus) liberam galáxias inteiras de conteúdo, conforme descrito na tela de assinatura no momento da compra.' },
                    { list: [
                            'Pelo site ou pelo app instalado pelo navegador: o pagamento é feito na fatura do nosso parceiro de pagamentos (Asaas), por Pix, cartão ou boleto. O cancelamento é feito na tela Premium; o acesso vale até o fim do período já pago.',
                            'Pelo aplicativo da App Store ou do Google Play: a compra, a renovação automática e o cancelamento são feitos na conta da loja (Apple ou Google), conforme as regras da loja. Cancelar a assinatura não exclui a conta, e excluir a conta não cancela a assinatura da loja: cancele também na loja.',
                            'Compras feitas pelo site podem ser desistidas em até 7 dias, com reembolso integral, como prevê o Código de Defesa do Consumidor (art. 49). Peça pelo e-mail de suporte.',
                            'Preços e o conteúdo de cada plano podem mudar. Mudanças de preço valem a partir da renovação seguinte, com aviso prévio.',
                        ] },
                    { p: 'O acesso dado por empresa, escola ou secretaria segue o contrato com a organização e termina quando o vínculo acaba.' },
                ],
            },
            {
                title: '5. Uso permitido',
                blocks: [
                    { p: 'Você se compromete a não:' },
                    { list: [
                            'copiar, baixar, gravar, revender ou distribuir os vídeos, textos, exercícios e demais conteúdos fora da plataforma;',
                            'tentar burlar limites, o registro de progresso (como pular vídeos), a correção das práticas ou as proteções técnicas;',
                            'acessar contas, dados ou organizações de outras pessoas;',
                            'usar robôs, raspagem de dados ou qualquer meio automatizado não autorizado;',
                            'publicar ou enviar conteúdo ilegal, ofensivo, discriminatório ou que viole direitos de terceiros.',
                        ] },
                    { p: 'O descumprimento pode levar à suspensão ou ao encerramento da conta, sem prejuízo de outras medidas cabíveis.' },
                ],
            },
            {
                title: '6. Conteúdo e propriedade intelectual',
                blocks: [
                    { p: 'A marca, o software, os personagens, os vídeos, os textos e os exercícios pertencem à Folks ou a seus licenciadores e são protegidos pela lei de direitos autorais e de propriedade industrial. A Folks concede a você uma licença pessoal, intransferível e não exclusiva para usar a plataforma enquanto sua conta estiver ativa, só para fins de estudo.' },
                ],
            },
            {
                title: '7. Certificados',
                blocks: [
                    { p: 'Os certificados são emitidos quando o curso é concluído conforme as regras da plataforma e da organização (por exemplo, a nota mínima da prova final). Cada certificado tem um código de verificação público. A Folks pode revogar certificados obtidos por fraude ou por violação destes Termos.' },
                ],
            },
            {
                title: '8. Disponibilidade e mudanças',
                blocks: [
                    { p: 'Trabalhamos para manter a plataforma disponível, mas pode haver interrupções para manutenção, por falhas de terceiros ou por motivos fora do nosso controle. Podemos incluir, alterar ou retirar conteúdos e funcionalidades para melhorar o produto.' },
                ],
            },
            {
                title: '9. Responsabilidade',
                blocks: [
                    { p: 'Na extensão permitida pela lei, a Folks não responde por danos indiretos decorrentes do uso do conteúdo educativo fora da plataforma, por falhas de conexão ou de aparelho do usuário, nem por atos de terceiros. Nada nestes Termos limita os direitos garantidos pelo Código de Defesa do Consumidor.' },
                ],
            },
            {
                title: '10. Encerramento e exclusão da conta',
                blocks: [
                    { p: `Você pode excluir sua conta a qualquer momento no aplicativo (Ajustes → Excluir minha conta) ou no site (${exports.LEGAL_PATHS.deleteAccount}). A exclusão é definitiva: os dados pessoais são apagados ou anonimizados, como descrito na Política de Privacidade.` },
                ],
            },
            {
                title: '11. Alterações destes Termos',
                blocks: [
                    { p: 'Podemos atualizar estes Termos. Mudanças relevantes serão avisadas na plataforma ou por e-mail antes de valer. Se você continuar usando depois da data de vigência, estará de acordo com a nova versão.' },
                ],
            },
            {
                title: '12. Lei aplicável, foro e contato',
                blocks: [
                    { p: `Estes Termos seguem as leis do Brasil. Fica eleito o foro de ${I.forum}, ressalvado o direito do consumidor de propor a ação no foro do seu domicílio.` },
                    { p: `Dúvidas e suporte: ${I.supportEmail}.` },
                ],
            },
        ],
    };
}
// ------------------------------------------------------------------ Política de Privacidade
function privacyPolicy() {
    return {
        title: 'Política de Privacidade',
        version: exports.PRIVACY_VERSION,
        updatedAt: exports.LEGAL_UPDATED_AT,
        intro: `Esta Política explica como ${who()} ("Folks", "nós") trata os dados pessoais de quem usa o ${I.product}, no site, no aplicativo e no app instalado pelo navegador, de acordo com a Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD).`,
        sections: [
            {
                title: '1. Quem é o responsável',
                blocks: [
                    { p: `A Folks é a controladora dos dados dos alunos individuais. Quando o acesso é dado por uma empresa, escola ou secretaria de educação, essa organização também decide sobre os dados das pessoas que ela cadastra e acompanha; nesses casos, a Folks trata os dados conforme o contrato e as instruções da organização.` },
                    { p: `Encarregado pelo tratamento de dados (DPO): ${I.dpoName}, pelo e-mail ${I.privacyEmail}.` },
                ],
            },
            {
                title: '2. Quais dados tratamos',
                blocks: [
                    { list: [
                            'Cadastro: nome, nome de exibição, e-mail, senha (guardada só como código irreversível) e data de nascimento.',
                            'Estudo: cursos e aulas feitos, respostas e resultados das práticas e provas, tempo assistido dos vídeos, XP, nível, dias seguidos, insígnias, certificados e preferências (meta diária, sons, narração).',
                            'Vínculo com organização: empresa, escola ou secretaria, papel, setor ou turma.',
                            'Pagamentos: o identificador do cliente no parceiro de pagamentos e o histórico de cobranças. O CPF ou CNPJ informado na assinatura vai direto ao parceiro de pagamentos; a Folks não o guarda. Dados de cartão nunca passam pela Folks.',
                            'Uso e segurança: endereço IP, tipo de aparelho e navegador nas sessões de login, e registros de ações administrativas.',
                            'Aparelho: um identificador para notificações, quando você permitir.',
                        ] },
                    { p: 'O microfone é usado só nas práticas de música, para reconhecer a nota tocada ou cantada, e o som é analisado no próprio aparelho: não é gravado nem enviado. A narração em voz alta usa a voz do próprio aparelho. Não usamos sua localização nem seus contatos.' },
                ],
            },
            {
                title: '3. Para que usamos e com qual base legal',
                blocks: [
                    { list: [
                            'Criar e manter sua conta, liberar conteúdos, registrar progresso e emitir certificados: execução do contrato (art. 7º, V).',
                            'Cobrar e manter o histórico de pagamentos e notas fiscais: execução do contrato e cumprimento de obrigação legal (art. 7º, II e V).',
                            'Mostrar à organização contratante o progresso das pessoas que ela cadastrou: execução do contrato com a organização e legítimo interesse (art. 7º, V e IX).',
                            'Segurança, prevenção a fraudes e registros de acesso, guardados por 6 meses como exige o Marco Civil da Internet (art. 15): obrigação legal e legítimo interesse.',
                            'Enviar e-mails de serviço (convites, nova senha, avisos de cobrança): execução do contrato.',
                            'Melhorar o produto com dados agregados de uso: legítimo interesse, sempre respeitando seus direitos.',
                        ] },
                    { p: 'Não vendemos dados pessoais e não fazemos publicidade direcionada a menores de idade.' },
                ],
            },
            {
                title: '4. Crianças e adolescentes',
                blocks: [
                    { p: 'O tratamento de dados de crianças e adolescentes segue o melhor interesse deles (LGPD, art. 14) e o Estatuto Digital da Criança e do Adolescente (Lei 15.211/2025).' },
                    { list: [
                            'Coletamos só o necessário para o estudo.',
                            'O cadastro de criança (menor de 12 anos) exige o consentimento de um dos pais ou responsável. No acesso dado por escola ou secretaria, a instituição responde por obter esse consentimento.',
                            'Menores de idade não veem anúncios, e não há publicidade direcionada por perfil.',
                            'Os pais ou responsáveis podem pedir acesso, correção ou exclusão dos dados pelo e-mail de privacidade.',
                        ] },
                ],
            },
            {
                title: '5. Com quem compartilhamos',
                blocks: [
                    { p: 'Só com quem precisamos para prestar o serviço, sob contrato e com as proteções adequadas:' },
                    { list: [
                            'Hospedagem e banco de dados: Vercel e Supabase (banco de dados no Brasil, em São Paulo).',
                            'Vídeos das aulas: Vimeo, que exibe o vídeo dentro da plataforma.',
                            'Pagamentos pelo site: Asaas.',
                            'Assinaturas pelo aplicativo: Apple (App Store), Google (Google Play) e RevenueCat, que gerencia as assinaturas das lojas.',
                            'E-mails de serviço: Resend.',
                            'A organização que contratou o seu acesso (empresa, escola ou secretaria), com os dados de progresso das pessoas que ela cadastrou.',
                            'Autoridades, quando a lei exigir ou por ordem judicial.',
                        ] },
                    { p: 'Alguns desses fornecedores guardam ou processam dados fora do Brasil (por exemplo, nos Estados Unidos). Nesses casos, a transferência segue a LGPD (art. 33), com cláusulas contratuais e medidas de segurança adequadas.' },
                ],
            },
            {
                title: '6. Por quanto tempo guardamos',
                blocks: [
                    { list: [
                            'Dados da conta e do estudo: enquanto a conta estiver ativa.',
                            'Registros de acesso: 6 meses (Marco Civil da Internet).',
                            'Dados de pagamento e fiscais: pelo prazo exigido pela legislação fiscal (em geral, 5 anos).',
                            'Certificados emitidos: o código de verificação continua válido para quem recebeu o certificado conferir a autenticidade.',
                        ] },
                    { p: 'Ao excluir a conta, os dados pessoais são apagados ou anonimizados, salvo o que a lei obriga a guardar.' },
                ],
            },
            {
                title: '7. Seus direitos',
                blocks: [
                    { p: 'Você pode, a qualquer momento: confirmar se tratamos seus dados, acessá-los, corrigi-los, pedir a anonimização ou exclusão, pedir a portabilidade, saber com quem compartilhamos, revogar o consentimento quando ele for a base legal e se opor a tratamentos que não sigam a LGPD.' },
                    { list: [
                            'Corrigir nome e preferências: no próprio aplicativo (Ajustes).',
                            `Excluir a conta: no aplicativo (Ajustes → Excluir minha conta) ou no site (${exports.LEGAL_PATHS.deleteAccount}).`,
                            `Demais pedidos: pelo e-mail ${I.privacyEmail}. Respondemos em até 15 dias.`,
                        ] },
                    { p: 'Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).' },
                ],
            },
            {
                title: '8. Cookies e armazenamento no aparelho',
                blocks: [
                    { p: 'No site, usamos apenas um cookie essencial para manter você conectado com segurança. No aplicativo e no app instalado pelo navegador, guardamos no aparelho o necessário para manter a sessão e funcionar sem internet. Não usamos cookies de publicidade. O player do Vimeo pode usar cookies próprios para exibir o vídeo.' },
                ],
            },
            {
                title: '9. Segurança',
                blocks: [
                    { p: 'Usamos conexão criptografada (HTTPS), senhas guardadas de forma irreversível, sessões que expiram, controle de acesso por perfil e isolamento entre organizações, além de registros de ações administrativas. Nenhum sistema é 100% seguro: se houver um incidente que possa trazer risco relevante, avisaremos você e a ANPD, como a lei exige.' },
                ],
            },
            {
                title: '10. Alterações desta Política',
                blocks: [
                    { p: 'Podemos atualizar esta Política. Mudanças relevantes serão avisadas na plataforma ou por e-mail. A data da versão vigente fica no topo desta página.' },
                ],
            },
        ],
    };
}
