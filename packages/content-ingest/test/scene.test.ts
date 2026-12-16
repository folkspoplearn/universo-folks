import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contentHash, gradeQuestion, ingest, publicQuestion, toStorage } from '../src';

const service = { type: 'SINGLE_CHOICE', prompt: 'O que você faz?', options: [{ text: 'Transferir', isCorrect: false }, { text: 'Pedir o número', isCorrect: true }], serviceScene: {
  who: 'ana', label: 'Ana · ao telefone', says: 'Meu pedido já saiu?', principle: 'Atenda no ritmo do cliente.',
  options: [{ text: 'Pedir o número', reaction: 'Ótimo, é o 55120.', satisfaction: 85, why: 'Foco e rapidez.' }, { text: 'Transferir', reaction: 'Sério?', satisfaction: 35, why: 'Desperdiça o tempo dela.' }],
} };
const sheet = { type: 'SINGLE_CHOICE', prompt: 'O que houve?', options: [{ text: 'Fórmula quebrou', isCorrect: false }, { text: 'Coluna estreita', isCorrect: true }], scene: {
  character: 'pedro', says: 'Aparece #####.', sheetBefore: { data: [['Cliente', 'Valor'], ['Alfa', '1250000']], cw: { B: 4 } }, sheetAfter: { data: [['Cliente', 'Valor'], ['Alfa', '1250000']], cw: { B: 11 }, hl: { B2: 'ok' } }, proofCaption: 'Coluna mais larga.',
} };
const run = (questions: unknown[]) => ingest({ content: { schemaVersion: 'folks.content/v1', planets: [{ key: 'planeta', slug: 'planeta', name: 'Planeta', category: 'para-a-vida', accessTier: 'FREE', courses: [{ key: 'planeta.curso', slug: 'curso', title: 'Curso', hasCertificate: false, units: [{ title: 'U1', lessons: [{ type: 'PRACTICE', title: 'Prática', questions }] }] }] }] } });
const qs = (r: ReturnType<typeof ingest>) => (r.bundle.planets[0].courses[0].units[0].lessons[0] as any).questions;
const stored = (q: any) => { const s = toStorage(q); return { ...s, id: 'q', points: 1, options: s.options.map((o, i) => ({ ...o, id: `o${i}` })) } as any; };

test('cenas do cliente são guardadas no formato único, sem erro, e reprocessar não muda nada', () => {
  const r = run([service, sheet]);
  assert.deepEqual(r.issues.filter((i) => i.severity === 'error'), []);
  assert.deepEqual(qs(r).map((q: any) => [q.scene.kind, q.scene.who]), [['SERVICE', 'ana'], ['SHEET', 'pedro']]);
  assert.equal(contentHash(ingest({ content: r.bundle }).bundle.planets), contentHash(r.bundle.planets));
});

test('antes de responder, a cena não revela a resposta', () => {
  const [a, b] = qs(run([service, sheet])).map((q: any) => publicQuestion(stored(q)) as any);
  assert.deepEqual(a.scene, { kind: 'SERVICE', says: 'Meu pedido já saiu?', who: 'ana', label: 'Ana · ao telefone' });
  assert.equal(b.scene.sheet.cw.B, 4);
  const txt = JSON.stringify([a, b]);
  for (const leak of ['Ótimo', 'satisfaction', 'Atenda no ritmo', 'Coluna mais larga', 'isCorrect', '"hl"']) assert.ok(!txt.includes(leak), `vazou: ${leak}`);
});

test('depois de responder: reação escolhida, caminho que funciona e prova na planilha', () => {
  const [a, b] = qs(run([service, sheet])).map(stored);
  const wrong = gradeQuestion(a, { questionId: 'q', optionIds: ['o0'] }).feedback.scene as any;
  assert.equal(wrong.chosen.reaction, 'Sério?');
  assert.equal(wrong.best.reaction, 'Ótimo, é o 55120.');
  assert.equal(wrong.principle, 'Atenda no ritmo do cliente.');
  const right = gradeQuestion(a, { questionId: 'q', optionIds: ['o1'] }).feedback.scene as any;
  assert.equal(right.chosen.satisfaction, 85);
  assert.equal(right.best, undefined, 'acertou: não repete o caminho');
  assert.equal((gradeQuestion(b, { questionId: 'q', optionIds: ['o1'] }).feedback.scene as any).caption, 'Coluna mais larga.');
});

test('avisa quando a reação não casa com a alternativa', () => {
  const r = run([{ ...service, serviceScene: { ...service.serviceScene, options: service.serviceScene.options.slice(1) } }]);
  assert.equal(r.issues.filter((i) => i.code === 'scene.reaction_missing').length, 1);
});
