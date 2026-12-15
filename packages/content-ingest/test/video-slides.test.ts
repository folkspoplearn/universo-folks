import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contentHash, ingest, vimeoUrlFrom } from '../src';

const check = { type: 'SINGLE_CHOICE', prompt: 'Segundo o vídeo, feedback é…', options: [{ text: 'Informação', isCorrect: true }, { text: 'Bronca', isCorrect: false }] };
const video = (vimeo: unknown) => ({ heading: 'Assista: o que é feedback', text: 'Veja o que ele é.', widget: { type: 'VIDEO', vimeo }, check });
const screen = (heading: string) => ({ heading, text: `Texto de ${heading}` });
const run = (slides: unknown[]) => ingest({ content: { schemaVersion: 'folks.content/v1', planets: [{ key: 'planeta', slug: 'planeta', name: 'Planeta', category: 'para-a-vida', accessTier: 'FREE', courses: [{
  key: 'planeta.curso', slug: 'curso', title: 'Curso', hasCertificate: false, units: [{ title: 'Unidade 1', lessons: [{ type: 'LESSON', title: 'Aula: feedback', slides }] }],
}] }] } });
const lessonsOf = (r: ReturnType<typeof ingest>) => r.bundle.planets[0].courses[0].units[0].lessons as any[];

test('vídeo dentro de uma tela vira etapa de vídeo, antes da aula com as outras telas', () => {
  const r = run([video('1246364597/9b31587cc2'), screen('Cinto'), screen('Prática')]);
  const [v, aula, ...rest] = lessonsOf(r);
  assert.equal(rest.length, 0);
  assert.equal(v.type, 'VIDEO');
  assert.equal(v.title, 'Assista: o que é feedback');
  assert.equal(v.vimeoUrl, 'https://vimeo.com/1246364597/9b31587cc2');
  assert.equal(v.description, 'Veja o que ele é.');
  assert.equal(v.check.prompt, check.prompt, 'a pergunta sobre o vídeo não se perde');
  assert.equal(aula.title, 'Aula: feedback');
  assert.deepEqual(aula.slides.map((s: any) => s.heading), ['Cinto', 'Prática']);
  assert.ok(!r.issues.some((i) => i.code === 'widget.unknown'));
  assert.deepEqual(r.issues.filter((i) => i.severity === "error"), []);
});

test('a ordem é mantida com vídeo no meio, e tela só de vídeo não deixa aula vazia', () => {
  assert.deepEqual(lessonsOf(run([screen('A'), video('1/ab'), screen('B')])).map((l) => [l.type, l.title]), [['LESSON', 'Aula: feedback'], ['VIDEO', 'Assista: o que é feedback'], ['LESSON', 'Aula: feedback (parte 2)']]);
  assert.deepEqual(lessonsOf(run([video('1/ab')])).map((l) => l.type), ['VIDEO']);
});

test('avisa vídeo sem código de acesso e vídeo sem link', () => {
  const semCodigo = run([video('1164812139')]);
  assert.equal(lessonsOf(semCodigo)[0].vimeoUrl, 'https://vimeo.com/1164812139');
  assert.equal(semCodigo.issues.filter((i) => i.code === 'video.no_hash').length, 1);
  const semLink = run([video('a definir')]);
  assert.equal(lessonsOf(semLink)[0].vimeoUrl, null);
  assert.equal(semLink.stats.videosPending, 1);
  assert.equal(run([video('1/ab')]).issues.filter((i) => i.code.startsWith('video.')).length, 0);
});

test('reprocessar o resultado normalizado não muda nada', () => {
  const a = run([video('1/ab'), screen('A')]).bundle;
  assert.equal(contentHash(ingest({ content: a }).bundle.planets), contentHash(a.planets));
});

test('vimeoUrlFrom aceita ID, ID/código e URL; recusa o resto', () => {
  assert.equal(vimeoUrlFrom(123), 'https://vimeo.com/123');
  assert.equal(vimeoUrlFrom('https://player.vimeo.com/video/123?h=ab'), 'https://player.vimeo.com/video/123?h=ab');
  assert.equal(vimeoUrlFrom('https://youtube.com/watch?v=1'), null);
  assert.equal(vimeoUrlFrom(undefined), null);
});
