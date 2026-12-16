// e2e: cenas de atendimento e de planilha (conteúdo do Empresarial): o aluno recebe a situação ANTES de responder
// sem nada que revele a resposta, e a reação do cliente ou a prova na planilha só DEPOIS da correção; na prova, nunca.
//   API num banco DE TESTE:  API_URL=http://localhost:3011/api node test/e2e/cenas.mjs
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
const service = { type: 'SINGLE_CHOICE', prompt: 'O que você faz?', methodology: 'service_scene', explanation: 'Foco e rapidez.', options: [{ text: 'Transferir', isCorrect: false }, { text: 'Pedir o número', isCorrect: true }], serviceScene: {
  who: 'ana', label: 'Ana · ao telefone', says: 'Meu pedido já saiu?', principle: 'PRINCIPIO-SECRETO',
  options: [{ text: 'Pedir o número', reaction: 'REACAO-BOA', satisfaction: 85, why: 'PORQUE-BOM' }, { text: 'Transferir', reaction: 'REACAO-RUIM', satisfaction: 35, why: 'PORQUE-RUIM' }] } };
const sheet = { type: 'SINGLE_CHOICE', prompt: 'O que houve?', methodology: 'excel_scene', options: [{ text: 'Fórmula quebrou', isCorrect: false }, { text: 'Coluna estreita', isCorrect: true }], scene: {
  character: 'pedro', says: 'Aparece #####.', sheetBefore: { data: [['Cliente', 'Valor'], ['Alfa', '1250000']], cw: { B: 4 } }, sheetAfter: { data: [['Cliente', 'PROVA-SECRETA'], ['Alfa', '1250000']], cw: { B: 11 } }, proofCaption: 'LEGENDA-SECRETA' } };
const slug = `cenas-${RUN}`;
const up = await call('POST', '/master/content/imports', M, { content: { schemaVersion: 'folks.content/v1', planets: [{ key: slug, slug, name: `Cenas ${RUN}`, category: 'para-a-vida', accessTier: 'FREE', courses: [{
  key: `${slug}.c`, slug: `c-${RUN}`, title: 'Cenas', accessTier: 'FREE', hasCertificate: true, units: [{ title: 'U1', lessons: [{ type: 'PRACTICE', title: 'Prática', questions: [service, sheet] }] }],
  exam: { title: 'Prova', questionSource: 'BANK', questions: [service, sheet], passingScore: 50 } }] }] } });
ok(up.status === 201 && up.body.errors === 0, 'importa as cenas sem erro', up.body.errors);
ok((await call('POST', `/master/content/imports/${up.body.id}/apply`, M, { publish: true })).body.status === 'APPLIED', 'gravado');

const A = (await call('POST', '/auth/register', null, { name: 'Aluna Cena', email: `cena-${RUN}@teste.example`, password: `Senha${RUN}1`, birthDate: '1995-03-10' })).body.accessToken;
const courseId = (await call('GET', `/catalog/planets/${slug}`, A)).body.courses[0].id;
const lessonId = (await call('GET', `/learning/courses/${courseId}/trail`, A)).body.units[0].lessons[0].id;
const SECRET = /SECRET|REACAO|PORQUE|satisfaction|isCorrect/;
const l = (await call('GET', `/learning/lessons/${lessonId}`, A)).body;
const qs = [...l.questions].sort((a, b) => a.methodology < b.methodology ? 1 : -1); // service, excel
ok(qs[0].scene?.says === 'Meu pedido já saiu?' && qs[0].scene.who === 'ana', 'o aluno vê quem fala e o que diz', qs[0].scene);
ok(qs[1].scene?.sheet?.data?.[1]?.[1] === '1250000', 'e a planilha do jeito que está');
ok(!SECRET.test(JSON.stringify(l)), 'antes de responder nada revela a resposta');
const pick = (q, t) => q.options.find((o) => o.text === t).id;
const r = (await call('POST', `/learning/lessons/${lessonId}/practice`, A, { answers: [{ questionId: qs[0].id, optionIds: [pick(qs[0], 'Transferir')] }, { questionId: qs[1].id, optionIds: [pick(qs[1], 'Coluna estreita')] }] })).body;
const items = new Map((r.result ?? r).items.map((i) => [i.questionId, i]));
const s0 = items.get(qs[0].id).scene, s1 = items.get(qs[1].id).scene;
ok(s0?.chosen?.reaction === 'REACAO-RUIM' && s0.best?.reaction === 'REACAO-BOA' && s0.principle === 'PRINCIPIO-SECRETO', 'errou: vê a reação do cliente, o caminho que funciona e o princípio');
ok(s1?.caption === 'LEGENDA-SECRETA' && s1.sheet.cw.B === 11, 'vê a prova na planilha');

const ex = (await call('POST', `/learning/courses/${courseId}/exam/start`, A, {})).body;
ok(ex.questions?.length === 2 && ex.questions.every((q) => q.scene?.says), 'a prova também traz a cena', ex.message);
ok(!SECRET.test(JSON.stringify(ex)), 'e a prova não revela a resposta');
const sub = (await call('POST', `/learning/exam-attempts/${ex.attemptId ?? ex.id}/submit`, A, { answers: ex.questions.map((q) => ({ questionId: q.id, optionIds: [q.options[0].id] })) }));
ok(sub.status < 300 && !SECRET.test(JSON.stringify(sub.body)), 'nem no resultado da prova (o aluno pode refazer)', sub.body.message ?? sub.status);
console.log(`\n${total - fails}/${total} verificações`);
process.exit(fails ? 1 : 0);
