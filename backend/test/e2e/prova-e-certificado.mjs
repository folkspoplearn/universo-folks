// e2e: prova final e certificado, do início ao fim, como colaborador de uma empresa.
//   API num banco DE TESTE, com PUBLIC_APP_URL=http://localhost:3100
//   API_URL=http://localhost:3011/api node test/e2e/prova-e-certificado.mjs
const API = process.env.API_URL ?? 'http://localhost:3011/api';
const RUN = Date.now().toString(36);
let fails = 0, total = 0;
const ok = (c, m, x) => { total++; console.log(`${c ? '✔' : '✘'} ${m}${x !== undefined ? ' -> ' + JSON.stringify(x).slice(0, 220) : ''}`); if (!c) fails++; };
const call = async (method, path, token, body) => {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j };
};
const M = (await call('POST', '/auth/login', null, { email: process.env.MASTER_EMAIL ?? 'master@folks.com.br', password: process.env.MASTER_PASSWORD ?? 'TroqueEssaSenha123' })).body.accessToken;

// curso com 4 questões de escolha + 2 simuladores na prova
const q = (n) => ({ type: 'SINGLE_CHOICE', prompt: `Pergunta ${n}?`, options: [{ text: `certa ${n}`, isCorrect: true }, { text: `errada ${n}`, isCorrect: false }] });
const sim = { type: 'SIMULATOR', prompt: 'Ajuste o simulador', simulator: { id: 'excel' } };
const slug = `prova-${RUN}`;
const up = await call('POST', '/master/content/imports', M, { content: { schemaVersion: 'folks.content/v1', planets: [{ key: slug, slug, name: `Prova ${RUN}`, category: 'para-o-trabalho', accessTier: 'PREMIUM', courses: [{
  key: `${slug}.c`, slug: `c-${RUN}`, title: 'Curso com prova', hasCertificate: true, units: [{ title: 'U1', lessons: [{ type: 'LESSON', title: 'Aula', slides: [{ heading: 'Oi', text: 'Olá' }] }] }],
  exam: { title: 'Certificação', questionSource: 'BANK', passingScore: 75, timeLimitMinutes: 30, questions: [q(1), sim, q(2), q(3), sim, q(4)] } }] }] } });
ok((await call('POST', `/master/content/imports/${up.body.id}/apply`, M, { publish: true })).body.status === 'APPLIED', 'curso com prova publicado');
const planet = (await call('GET', '/master/content/planets', M)).body.find((p) => p.slug === slug);

// empresa com 2 tentativas e 24 h de espera
const ten = (await call('POST', '/master/tenants', M, { legalName: `Emp ${RUN}`, tradeName: `Empresa ${RUN}`, joinCode: `PRV-${RUN.toUpperCase().slice(-6)}`, settings: { maxCollaborators: 5, maxAdmins: 1, maxExamAttempts: 2, examRetryCooldownHrs: 24 } })).body.tenant;
const rel = await call('PUT', `/companies/${ten.id}/planets/${planet.id}`, M, { enabled: true, allDepartments: true });
ok(rel.status < 300, 'planeta liberado para a empresa', rel.body?.message ?? rel.status);
const join = async (n) => (await call('POST', '/auth/register', null, { name: `Pessoa ${n} da Silva`, email: `p${n}-${RUN}@teste.example`, password: `Senha${RUN}1`, birthDate: '1990-01-01', companyCode: ten.joinCode })).body.accessToken;
const A = await join('Ana');
const trail = async (t) => (await call('GET', `/learning/courses/${courseId}/trail`, t)).body;
const courseId = (await call('GET', `/catalog/planets/${slug}`, A)).body.courses[0].id;

let t = await trail(A);
ok(t.exam.state === 'LOCKED' && t.exam.questionCount === 4, 'prova bloqueada antes da trilha, e simulador não conta', [t.exam.state, t.exam.questionCount]);
ok((await call('POST', `/learning/courses/${courseId}/exam/start`, A, {})).status === 403, 'não dá para começar sem concluir a trilha');
await call('POST', `/learning/lessons/${t.units[0].lessons[0].id}/complete`, A, {});

const start = async (tk) => (await call('POST', `/learning/courses/${courseId}/exam/start`, tk, {}));
const e1 = (await start(A)).body;
ok(e1.questions?.length === 4 && e1.questions.every((x) => x.type !== 'SIMULATOR'), 'simulador fica fora da prova');
ok(!!e1.serverTime && !!e1.expiresAt, 'traz a hora do servidor e o fim do tempo');
ok((await start(A)).body.attemptId === e1.attemptId, 'começar de novo retoma a mesma tentativa');
const answers = (ex, right) => ex.questions.map((x, i) => ({ questionId: x.id, optionIds: [x.options.find((o) => o.text.startsWith(i < right ? 'certa' : 'errada')).id] }));
const [s1, dup] = await Promise.all([1, 2].map(() => call('POST', `/learning/exam-attempts/${e1.attemptId}/submit`, A, { answers: answers(e1, 2) })));
ok([s1, dup].filter((r) => r.status < 300).length === 1, 'envio em dobro: só um vale', [s1.status, dup.status]);
const r1 = (s1.status < 300 ? s1 : dup).body;
ok(r1.passed === false && r1.scorePct === 50 && r1.attemptsLeft === 1 && !r1.certificates, 'reprovado com 50%, sobra 1 tentativa, sem certificado');
ok(!/correctOptionIds|isCorrect|certa/.test(JSON.stringify(r1)), 'o resultado não entrega as respostas');

const e2 = (await start(A)).body;
const r2 = (await call('POST', `/learning/exam-attempts/${e2.attemptId}/submit`, A, { answers: answers(e2, 3) })).body;
ok(r2.passed && r2.scorePct === 75 && !!r2.certificates?.courseCertificate?.code, 'aprovado na nota mínima: certificado emitido na hora', r2.certificates);
ok(!!r2.certificates?.planetCertificate?.code, 'fechou todos os cursos: certificado do planeta');
const code = r2.certificates.courseCertificate.code;
t = await trail(A);
ok(t.exam.passed && t.progressPct === 100, 'trilha em 100%');
ok((await start(A)).status === 400, 'aprovado não refaz a prova');
ok((await call('GET', '/me/certificates', A)).body.length === 2, 'os dois certificados aparecem em "Meus certificados"');

const html = (await call('GET', `/certificates/${code}/html`, A)).body;
ok(html.includes('Pessoa Ana da Silva') && html.includes('Curso com prova') && html.includes(`/certificado/${code}`), 'certificado com nome, curso e link público de validação');
ok(html.includes('print-color-adjust'), 'o PDF sai com o fundo');
const v = await call('GET', `/certificates/verify/${code}`);
ok(v.body.valid === true && v.body.data.studentName === 'Pessoa Ana da Silva', 'validação pública confirma');

const B = await join('Bia');
ok((await call('GET', `/certificates/${code}/html`, B)).status === 403, 'colega não abre o certificado de outra pessoa');
await call('POST', `/learning/lessons/${t.units[0].lessons[0].id}/complete`, B, {});
for (let i = 0; i < 2; i++) { const e = (await start(B)).body; await call('POST', `/learning/exam-attempts/${e.attemptId}/submit`, B, { answers: answers(e, 0) }); }
const tb = await trail(B);
ok(!tb.exam.canAttempt && !!tb.exam.nextAttemptAt && (await start(B)).status === 403, 'tentativas esgotadas: só depois da espera', tb.exam.nextAttemptAt);
await call('POST', `/master/certificates/${code}/revoke`, M, {});
ok((await call('GET', `/certificates/verify/${code}`)).body.valid === false, 'certificado revogado aparece como inválido');

if (process.env.SQL) {
  // deixar o tempo acabar conta como tentativa
  const { execFileSync } = await import('node:child_process');
  const [cmd, ...args] = process.env.SQL.split(' ');
  const C = await join('Cris');
  await call('POST', `/learning/lessons/${t.units[0].lessons[0].id}/complete`, C, {});
  const e = (await start(C)).body;
  execFileSync(cmd, [...args, `update exam_attempts set expires_at = (now() at time zone 'utc') - interval '10 minutes' where id='${e.attemptId}'`]);
  const n = (await start(C)).body;
  const tc = await trail(C);
  ok(n.attemptId !== e.attemptId && tc.exam.attemptsLeft === 1, 'tempo esgotado sem enviar conta como tentativa', tc.exam.attemptsLeft);
}
console.log(`\n${total - fails}/${total} verificações`);
process.exit(fails ? 1 : 0);
