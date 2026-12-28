import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activityOf, nextScene, pickScene, rewindScene, sceneShown, settleLiveSim, simChartSvg, simFrameOf, slideLiveSim, startLiveSim, startScene, type SceneActivity, type SimMedia } from '../src';

const round = (n: number) => ({ q: 'E agora?', ini: `c${n}`, fala: 'Oi', opts: [['Certa', `c${n}ok`, 'Deu.', 1], ['Errada', `c${n}no`, 'Não deu.', 0]] });
const scene = (n = 2) => activityOf({ type: 'CENA', who: 'Nina', rounds: Array.from({ length: n }, (_, i) => round(i)) }) as SceneActivity;
const choose = (a: SceneActivity, s: ReturnType<typeof startScene>, ok: boolean) => pickScene(a, s, a.rounds[s.r].options.findIndex((o) => o.ok === ok));

test('cena: errar mostra a consequência, volta no tempo e não conclui', () => {
  const a = scene();
  assert.deepEqual([...a.scenes].sort(), ['c0', 'c0no', 'c0ok', 'c1', 'c1no', 'c1ok']);
  let s = choose(a, startScene(), false);
  assert.equal(sceneShown(a, s), 'c0no');
  assert.equal(nextScene(a, s), s); // com a errada não avança
  assert.equal(choose(a, s, true), s); // precisa voltar antes de escolher outra
  s = rewindScene(a, s);
  assert.equal(sceneShown(a, s), 'c0');
  assert.equal(s.tried.length, 1);
  s = choose(a, s, true);
  assert.equal(s.done, false);
  s = choose(a, nextScene(a, s), true);
  assert.equal(sceneShown(a, s), 'c1ok');
  assert.equal(s.done, true);
});
test('cena sem opção certa ou com nome de imagem estranho não abre', () => {
  assert.equal(activityOf({ type: 'CENA', rounds: [{ ...round(0), opts: [['a', 'x', '', 0], ['b', 'y', '', 0]] }] }), null);
  assert.equal(activityOf({ type: 'CENA', rounds: [{ ...round(0), ini: '../../etc' }] }), null);
  assert.equal(activityOf({ type: 'SIM', sim: 'a,b' }), null);
});

const media: SimMedia = { controls: [{ key: 'a', label: 'A', labels: ['0', '1', '2'], start: 1 }, { key: 'b', label: 'B', labels: ['x', 'y'], start: 0 }], frames: { '1,0': { msg: 'início' }, '2,1': { msg: 'fim' } } };
test('simulador: o resultado acompanha o arraste, e o ajuste só conta ao soltar', () => {
  let s = startLiveSim(media);
  assert.equal(simFrameOf(media, s).msg, 'início');
  s = slideLiveSim(media, slideLiveSim(media, s, 0, 0), 0, 9);
  assert.deepEqual([s.at, s.moves], [[2, 0], 0]);
  s = settleLiveSim(s);
  assert.equal(s.moves, 1);
  assert.equal(settleLiveSim(s), s); // soltar sem mudar não conta
  s = settleLiveSim(slideLiveSim(media, s, 1, 1));
  assert.deepEqual([simFrameOf(media, s).msg, s.moves], ['fim', 2]);
});
test('gráfico: escapa o texto, ignora cor estranha e aguenta tudo zero', () => {
  const svg = simChartSvg({ type: 'bar', bars: [{ l: '<b>x</b>', v: 0, c: '"/><script>' }, { l: 'y', v: 1234.56 }] });
  assert.ok(!svg.includes('<script') && !svg.includes('<b>') && svg.includes('1.234,6'));
  assert.ok(!simChartSvg({ type: 'line', pts: [0, 0], ticks: [[0, 'hoje']] }).includes('NaN'));
  assert.equal(simChartSvg({ type: 'pizza' }), '');
});
