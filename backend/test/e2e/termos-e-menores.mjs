// e2e: aceite dos Termos/Privacidade no cadastro e autorização do responsável para menores de 12.
// Rode contra um banco DE TESTE (skill testes-e2e):
//   bash ../skills/testes-e2e/banco-teste.sh criar termos
//   PORT=3011 DATABASE_URL=...universo_folks_test_termos node dist/main.js
//   API_URL=http://localhost:3011/api node test/e2e/termos-e-menores.mjs
const API = process.env.API_URL ?? 'http://localhost:3011/api';
const RUN = Date.now().toString(36);
let fails = 0, total = 0;
const ok = (c, m, x) => { total++; console.log(`${c ? '✔' : '✘'} ${m}${x !== undefined ? ' -> ' + JSON.stringify(x).slice(0, 200) : ''}`); if (!c) fails++; };
const call = async (method, path, token, body) => {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j };
};
const year = new Date().getFullYear();
const base = (who, birthDate, extra = {}) => ({ name: `Teste ${who}`, email: `${who}-${RUN}@termos.example`, password: `Senha${RUN}1`, birthDate, ...extra });

const kid = await call('POST', '/auth/register', null, base('crianca', `${year - 8}-03-10`, { acceptedTermsVersion: '2026-12-10', acceptedPrivacyVersion: '2026-12-10' }));
ok(kid.status === 400 && kid.body.error === 'guardian_consent_required', 'criança de 8 anos sem autorização do responsável é recusada', kid.body.message);
const kidOk = await call('POST', '/auth/register', null, base('crianca2', `${year - 8}-03-10`, { acceptedTermsVersion: '2026-12-10', acceptedPrivacyVersion: '2026-12-10', guardianConsent: true }));
ok(kidOk.status === 201 && !!kidOk.body.accessToken, 'com a autorização do responsável, a conta da criança é criada', kidOk.status);
const teen = await call('POST', '/auth/register', null, base('adolescente', `${year - 14}-01-01`, { acceptedTermsVersion: '2026-12-10' }));
ok(teen.status === 201, 'adolescente de 14 anos não precisa da autorização no cadastro', teen.status);
const old = await call('POST', '/auth/register', null, base('sem-aceite', '1990-05-05'));
ok(old.status === 201, 'cadastro sem a versão aceita continua aceito (app antigo ou PWA em cache)', old.status);

// o aceite (versão, IP, aparelho e autorização do responsável) vai para audit_logs, ação user.terms_accept:
// confira no banco de teste: select data from audit_logs where action = 'user.terms_accept';

console.log(`\n${total - fails}/${total} verificações — ${fails ? fails + ' FALHA(S)' : 'TODAS PASSARAM'}`);
process.exit(fails ? 1 : 0);
