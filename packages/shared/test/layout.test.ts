import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PROTO_ICONS, astroSvg, planetName, planetSerie, planetSvg, protoShade, serieName, slideVisual } from '../src';

test('Escola: a série sai do nome do planeta ("· 3º ano", "· 2ª série") e some do nome mostrado', () => {
  assert.equal(planetSerie('Matemática · 3º ano'), '3');
  assert.equal(planetSerie('Química · 3ª série'), 'm3');
  assert.equal(planetSerie('Inglês · 1o ano'), '1');
  assert.equal(planetSerie('Música'), '');
  assert.equal(planetName('Química · 3ª série'), 'Química');
  assert.equal(planetName('Vida adulta · finanças'), 'Vida adulta · finanças');
  assert.equal(serieName('m3'), '3ª série do médio');
  assert.equal(serieName('5'), '5º ano');
});

test('visual da tela da aula: fórmula, fichas, figura e legenda viram blocos, sem HTML', () => {
  const keq = slideVisual('<div class="keq sm">CH₃–CH₂–OH <small>etanol</small><br>CH₃–COOH <small>vinagre</small></div>');
  assert.deepEqual(keq, [{ kind: 'keq', small: true, lines: [[{ t: 'CH₃–CH₂–OH ' }, { t: 'etanol', b: false, cyan: false, small: true }], [{ t: 'CH₃–COOH ' }, { t: 'vinagre', b: false, cyan: false, small: true }]] }]);
  const chips = slideVisual('<div class="vchips"><span>2 × 6 <b>12</b></span><span>10 × 8 <b>80</b></span></div>');
  assert.equal(chips[0].kind, 'chips');
  assert.deepEqual(chips[0].kind === 'chips' && chips[0].chips.map((c) => c.map((r) => r.t).join('')), ['2 × 6 12', '10 × 8 80']);
  const fig = slideVisual('<svg class="vis" viewBox="0 0 90 72" style="max-width:135px"><circle r="1"/></svg><p class="vcap">3 fileiras de 4 = <b>12</b></p>');
  assert.equal(fig[0].kind, 'svg');
  assert.equal(fig[0].kind === 'svg' && fig[0].maxWidth, 135);
  assert.ok(fig[0].kind === 'svg' && !/style=|class=/.test(fig[0].svg));
  assert.deepEqual(fig[1], { kind: 'cap', runs: [{ t: '3 fileiras de 4 = ' }, { t: '12', b: true, cyan: false, small: false }] });
  assert.deepEqual(slideVisual(''), []);
  assert.deepEqual(slideVisual('<p>Só texto</p>'), [{ kind: 'text', text: 'Só texto' }]);
});

test('peças do protótipo: planeta 2D com anel e figurinha, cinza quando em breve; astronauta e ícones em SVG', () => {
  const cols = ['#8b5cff', '#24106a', '#d6c8ff', '#ff5fa2'];
  const p = planetSvg({ cols, orb: ['note'], ring: true });
  assert.match(p, /<ellipse[^>]+stroke="#d6c8ff"/);
  assert.match(p, new RegExp(`stop-color="${protoShade('#8b5cff', 0.4)}"`));
  assert.match(p, /<svg x="38" y="38" width="24" height="24"/);
  assert.doesNotMatch(planetSvg({ cols, ring: false }), /<ellipse/);
  assert.match(planetSvg({ cols, soon: true }), /stop-color="#8a8fa0"/);
  assert.equal(protoShade('#808080', -0.5), '#404040');
  assert.match(astroSvg({ mood: 'celebrate' }), /^<svg/);
  for (const k of ['fire', 'xp', 'tabHome', 'tabCourses', 'tabHangar', 'tabPrem', 'tabCfg', 'speaker', 'x', 'r', 'l', 'search'] as const) assert.match(PROTO_ICONS[k], /^<svg/);
});
