// e2e: atividades das aulas, "confere rapidinho" do vídeo e simuladores da prática chegam ao aluno e são corrigidos.
//   API num banco DE TESTE:  API_URL=http://localhost:3000/api node test/e2e/atividades-e-simuladores.mjs
//   CONTEUDO=arquivo.json usa um curso próprio (folks.content/v1 com 1 planeta) em vez do exemplo. Imprime o acesso do aluno criado.
import { readFileSync } from 'node:fs';
const API = process.env.API_URL ?? 'http://localhost:3000/api';
const RUN = Date.now().toString(36);
let fails = 0, total = 0;
const ok = (c, m, x) => { total++; console.log(`${c ? '✔' : '✘'} ${m}${x !== undefined ? ' -> ' + JSON.stringify(x).slice(0, 260) : ''}`); if (!c) fails++; };
const call = async (method, path, token, body) => {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j };
};
const M = (await call('POST', '/auth/login', null, { email: process.env.MASTER_EMAIL ?? 'master@folks.com.br', password: process.env.MASTER_PASSWORD ?? 'TroqueEssaSenha123' })).body.accessToken;

const check = { type: 'SINGLE_CHOICE', prompt: 'Conferiu?', options: [{ text: 'sim', isCorrect: true, feedback: 'isso' }, { text: 'não', isCorrect: false, feedback: 'reveja' }] };
const exemplo = { schemaVersion: 'folks.content/v1', planets: [{ key: 'x', slug: 'x', name: 'Atividades', category: 'para-o-trabalho', accessTier: 'FREE', courses: [{
  key: 'x.c', slug: 'c', title: 'Curso de atividades', units: [{ title: 'U1', lessons: [
    { type: 'LESSON', title: 'Aula', slides: [{ heading: 'Ordem', text: 'Monte.', widget: { type: 'ORDEM', list: ['um', 'dois', 'três'], fb: 'ok' }, check }] },
    { type: 'PRACTICE', title: 'Prática', questions: [
      { type: 'SIMULATOR', prompt: 'Ligue os pares', simulator: { id: 'liga', pairs: [['a', '1'], ['b', '2']] } },
      { type: 'SIMULATOR', prompt: 'Complete a planilha', simulator: { id: 'excel', tools: [], rows: 3, cols: 2, data: [['a', '1']], steps: [{ t: 'Digite 2 em B2', ok: { res: { B2: 2 } } }] } },
    ] },
    { type: 'VIDEO', title: 'Vídeo', vimeoUrl: 'https://vimeo.com/123456789/abcdef1234', check },
  ] }] }] }] };
const content = process.env.CONTEUDO ? JSON.parse(readFileSync(process.env.CONTEUDO, 'utf8')) : exemplo;
const p = content.planets[0];
const slug = `atividades-${RUN}`;
Object.assign(p, { key: slug, slug, name: `${p.name} ${RUN}` });
p.courses.forEach((c, i) => Object.assign(c, { key: `${slug}.${i}`, slug: `c${i}-${RUN}` }));

const up = await call('POST', '/master/content/imports', M, { content });
const warns = (up.body.report?.issues ?? up.body.issues ?? []).filter((i) => /widget\.unknown|simulator\.unknown/.test(i.code));
ok(up.status < 300 && warns.length === 0, 'importação não avisa que falta tela', up.status < 300 ? warns : up.body);
ok((await call('POST', `/master/content/imports/${up.body.id}/apply`, M, { publish: true })).body.status === 'APPLIED', 'curso publicado');

const planet = (await call('GET', '/master/content/planets', M)).body.find((x) => x.slug === slug);
const ten = (await call('POST', '/master/tenants', M, { legalName: `Emp ${RUN}`, tradeName: `Empresa ${RUN}`, joinCode: `ATV-${RUN.toUpperCase().slice(-6)}`, settings: { maxCollaborators: 5, maxAdmins: 1 } })).body.tenant;
await call('PUT', `/companies/${ten.id}/planets/${planet.id}`, M, { enabled: true, allDepartments: true });
const login = { email: `ana-${RUN}@teste.example`, password: `Senha${RUN}1` };
const A = (await call('POST', '/auth/register', null, { name: 'Ana da Silva', ...login, birthDate: '1990-01-01', companyCode: ten.joinCode })).body.accessToken;
const courseId = (await call('GET', `/catalog/planets/${slug}`, A)).body.courses[0].id;
const trail = async () => (await call('GET', `/learning/courses/${courseId}/trail`, A)).body.units.flatMap((u) => u.lessons);
if (process.env.SO_PREPARAR) { console.log(JSON.stringify({ ...login, courseId, lessons: (await trail()).map((l) => [l.id, l.type, l.title]) })); process.exit(fails ? 1 : 0); }

const [aula, pratica, video] = await trail();
const l1 = (await call('GET', `/learning/lessons/${aula.id}`, A)).body;
ok(l1.content?.slides?.[0]?.widget?.type === 'ORDEM' && l1.content.slides[0].check?.options?.length === 2, 'aula traz a atividade e a checagem');
await call('POST', `/learning/lessons/${aula.id}/complete`, A);
const l2 = (await call('GET', `/learning/lessons/${pratica.id}`, A)).body;
ok(l2.questions?.[1]?.simulator?.steps?.length === 1, 'prática traz os dados do simulador');
const r = (await call('POST', `/learning/lessons/${pratica.id}/practice`, A, { answers: l2.questions.map((q, i) => ({ questionId: q.id, simulator: { correct: i === 0 } })) })).body;
const res = r.result ?? r;
ok(res.correct === 1 && res.total === 2, 'simulador concluído conta como acerto; desistência, como erro', [res.correct, res.total, r.message]);
const l3 = (await call('GET', `/learning/lessons/${video.id}`, A)).body;
ok(l3.check?.prompt === 'Conferiu?', 'vídeo traz o "confere rapidinho"', l3.check?.prompt ?? l3);

console.log(`\n${total - fails}/${total} verificações`);
process.exit(fails ? 1 : 0);
