// e2e: vídeo que vem DENTRO de uma tela da aula (widget VIDEO, formato do Empresarial) vira etapa de vídeo:
// toca na web e no app, conta os 90% e recebe do Vimeo o código de acesso que faltou no arquivo.
// Usa um Vimeo simulado (este roteiro sobe o servidor). Rode contra um banco DE TESTE (skill testes-e2e):
//   bash ../skills/testes-e2e/banco-teste.sh criar vtela
//   PORT=3011 VIMEO_API_URL=http://localhost:4998 VIMEO_ACCESS_TOKEN=teste DATABASE_URL=...universo_folks_test_vtela node dist/main.js
//   API_URL=http://localhost:3011/api node test/e2e/video-na-tela.mjs
import { createServer } from 'node:http';
const API = process.env.API_URL ?? 'http://localhost:3011/api';
const RUN = Date.now().toString(36);
let fails = 0, total = 0;
const ok = (c, m, x) => { total++; console.log(`${c ? '✔' : '✘'} ${m}${x !== undefined ? ' -> ' + JSON.stringify(x).slice(0, 260) : ''}`); if (!c) fails++; };
const call = async (method, path, token, body) => {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; }
  return { status: r.status, body: j };
};

// Vimeo simulado: 111 é não listado (devolve o código no link); 333 não existe
const asked = [];
const vimeo = createServer((req, res) => {
  const id = req.url.match(/\/videos\/(\d+)/)?.[1];
  asked.push(id);
  if (id === '333') { res.writeHead(404); return res.end('{}'); }
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ uri: `/videos/${id}`, name: `Vídeo ${id}`, duration: 20, link: `https://vimeo.com/${id}/codigo${id}`, pictures: { base_link: `https://img.example/${id}` }, privacy: { view: 'unlisted', embed: 'public' }, status: 'available' }));
});
await new Promise((r) => vimeo.listen(Number(process.env.VIMEO_MOCK_PORT ?? 4998), r));

const M = (await call('POST', '/auth/login', null, { email: process.env.MASTER_EMAIL ?? 'master@folks.com.br', password: process.env.MASTER_PASSWORD ?? 'TroqueEssaSenha123' })).body.accessToken;
ok(!!M, 'MASTER faz login');

const check = { type: 'SINGLE_CHOICE', prompt: 'Segundo o vídeo, feedback é…', options: [{ text: 'Informação', isCorrect: true }, { text: 'Bronca', isCorrect: false }] };
const aula = (t, vimeoRef) => ({ type: 'LESSON', title: `Aula: ${t}`, slides: [
  { heading: `Assista: ${t}`, text: `Veja ${t}.`, widget: { type: 'VIDEO', vimeo: vimeoRef }, check },
  { heading: `Resumo ${t}`, text: 'O que fica.' },
] });
const pratica = { type: 'PRACTICE', title: 'Prática', questions: [check] };
const slug = `vtela-${RUN}`;
const bundle = { schemaVersion: 'folks.content/v1', planets: [{ key: slug, slug, name: `Vídeo na tela ${RUN}`, category: 'para-a-vida', accessTier: 'FREE', courses: [{
  key: `${slug}.c`, slug: `c-${RUN}`, title: 'Curso E2E', accessTier: 'FREE', hasCertificate: false,
  units: [{ title: 'U1', lessons: [aula('um', '111'), pratica, aula('dois', '222/meucodigo'), aula('três', '333')] }],
}] }] };
const up = await call('POST', '/master/content/imports', M, { content: bundle, label: 'e2e vídeo na tela' });
ok(up.status === 201 && up.body.errors === 0, 'lote validado sem erro', [up.status, up.body.errors]);
ok(up.body.stats?.lessons?.VIDEO === 3 && up.body.stats?.lessons?.LESSON === 3, '3 vídeos viram etapas próprias e as 3 aulas continuam', up.body.stats?.lessons);
const issues = (await call('GET', `/master/content/imports/${up.body.id}`, M)).body.issues ?? [];
ok(issues.filter((i) => i.code === 'video.no_hash').length === 2, 'a prévia avisa os 2 vídeos sem código de acesso');
const ap = await call('POST', `/master/content/imports/${up.body.id}/apply`, M, { publish: true });
ok(ap.body.status === 'APPLIED', 'lote gravado', ap.body.status ?? ap.body.message);
const asksFirst = asked.length;

const again = await call('POST', '/master/content/imports', M, { content: bundle });
ok(again.body.plan?.planets?.[0]?.action === 'UNCHANGED', 'reenviar o mesmo arquivo não muda nada', again.body.plan?.planets?.[0]?.action);
await call('POST', `/master/content/imports/${again.body.id}/apply`, M, {});
ok(asked.length === asksFirst, 'curso sem mudança não consulta o Vimeo de novo', [asksFirst, asked.length]);

// ---- aluno
const reg = await call('POST', '/auth/register', null, { name: 'Aluna Vídeo', email: `vtela-${RUN}@teste.example`, password: `Senha${RUN}1`, birthDate: '1995-03-10' });
const A = reg.body.accessToken;
const planet = (await call('GET', `/catalog/planets/${slug}`, A)).body;
const trail = (await call('GET', `/learning/courses/${planet.courses[0].id}/trail`, A)).body;
const steps = trail.units[0].lessons;
ok(steps.map((l) => l.type).join() === 'VIDEO,LESSON,PRACTICE,VIDEO,LESSON,VIDEO,LESSON', 'trilha: vídeo, aula, prática…', steps.map((l) => l.type));
const l1 = (await call('GET', `/learning/lessons/${steps[0].id}`, A)).body;
ok(l1.video?.embedUrl === 'https://player.vimeo.com/video/111?h=codigo111', 'vídeo sem código no arquivo recebe o código do Vimeo', l1.video?.embedUrl);
ok(l1.video?.durationSeconds === 20 && l1.description === 'Veja um.', 'duração do Vimeo e texto de apresentação chegam ao app', [l1.video?.durationSeconds, l1.description]);
ok(!JSON.stringify(l1).includes('isCorrect'), 'a pergunta guardada não expõe a resposta ao aluno');
const skip = await call('POST', `/learning/lessons/${steps[0].id}/complete`, A, {});
ok(skip.status === 400, 'não dá para concluir o vídeo sem assistir', skip.body?.message);
const p1 = await call('POST', `/learning/lessons/${steps[0].id}/video-progress`, A, { watchedSeconds: 15 });
await new Promise((r) => setTimeout(r, 2500));
const p2 = await call('POST', `/learning/lessons/${steps[0].id}/video-progress`, A, { watchedSeconds: 19, ended: true });
ok(p1.body.completed === false && p2.body.completed !== false && p2.status < 300, 'conclui ao passar de 90%', [p1.body.completed, p2.body.completed ?? p2.body]);
const next = p2.body.next?.lessonId;
ok(next === steps[1].id, 'depois do vídeo vem a aula com as outras telas');
const late = await call('POST', `/learning/lessons/${steps[0].id}/video-progress`, A, { watchedSeconds: 3 });
ok(late.body.completed === true && late.body.next?.lessonId === steps[1].id, 'progresso atrasado de vídeo concluído continua apontando a próxima etapa');
// vídeo sem duração conhecida (o Vimeo não respondeu): conclui no "fim", e a pausa atrasada traz a próxima etapa
for (const s of steps.slice(1, 5)) {
  if (s.type === 'LESSON') await call('POST', `/learning/lessons/${s.id}/complete`, A, {});
  if (s.type === 'PRACTICE') { const p = (await call('GET', `/learning/lessons/${s.id}`, A)).body; await call('POST', `/learning/lessons/${s.id}/practice`, A, { answers: [{ questionId: p.questions[0].id, optionIds: [p.questions[0].options[0].id] }] }); }
  if (s.type === 'VIDEO') { await call('POST', `/learning/lessons/${s.id}/video-progress`, A, { watchedSeconds: 15 }); await new Promise((r) => setTimeout(r, 2500)); await call('POST', `/learning/lessons/${s.id}/video-progress`, A, { watchedSeconds: 20, ended: true }); }
}
const e1 = await call('POST', `/learning/lessons/${steps[5].id}/video-progress`, A, { watchedSeconds: 10, ended: true });
const e2 = await call('POST', `/learning/lessons/${steps[5].id}/video-progress`, A, { watchedSeconds: 10 });
ok(e1.body.next?.lessonId === steps[6].id && e2.body.completed === true && e2.body.next?.lessonId === steps[6].id, 'sem duração: conclui no fim, e a pausa atrasada traz a próxima etapa', [e1.body.message ?? e1.body.completed, e2.body.completed]);
const l2 = (await call('GET', `/learning/lessons/${steps[1].id}`, A)).body;
ok(l2.content?.slides?.length === 1 && !l2.content.slides[0].widget, 'a aula não repete a tela do vídeo');

// ---- MASTER: o código do arquivo vale sobre o do Vimeo; vídeo inexistente não derruba a importação
const tree = (await call('GET', `/master/content/planets/${slug}/tree`, M)).body;
const vids = tree.courses[0].units[0].lessons.filter((l) => l.type === 'VIDEO');
ok(vids[1].vimeoHash === 'meucodigo' && vids[2].vimeoVideoId === '333' && !vids[2].vimeoHash, 'código do arquivo é mantido; vídeo não encontrado fica sem código', vids.map((v) => v.vimeoHash));

vimeo.close();
console.log(`\n${total - fails}/${total} verificações`);
process.exit(fails ? 1 : 0);
