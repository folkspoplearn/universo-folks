"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const src_1 = require("../src");
(0, node_test_1.test)('Escola: a série sai do nome do planeta ("· 3º ano", "· 2ª série") e some do nome mostrado', () => {
    strict_1.default.equal((0, src_1.planetSerie)('Matemática · 3º ano'), '3');
    strict_1.default.equal((0, src_1.planetSerie)('Química · 3ª série'), 'm3');
    strict_1.default.equal((0, src_1.planetSerie)('Inglês · 1o ano'), '1');
    strict_1.default.equal((0, src_1.planetSerie)('Música'), '');
    strict_1.default.equal((0, src_1.planetName)('Química · 3ª série'), 'Química');
    strict_1.default.equal((0, src_1.planetName)('Vida adulta · finanças'), 'Vida adulta · finanças');
    strict_1.default.equal((0, src_1.serieName)('m3'), '3ª série do médio');
    strict_1.default.equal((0, src_1.serieName)('5'), '5º ano');
});
(0, node_test_1.test)('visual da tela da aula: fórmula, fichas, figura e legenda viram blocos, sem HTML', () => {
    const keq = (0, src_1.slideVisual)('<div class="keq sm">CH₃–CH₂–OH <small>etanol</small><br>CH₃–COOH <small>vinagre</small></div>');
    strict_1.default.deepEqual(keq, [{ kind: 'keq', small: true, lines: [[{ t: 'CH₃–CH₂–OH ' }, { t: 'etanol', b: false, cyan: false, small: true }], [{ t: 'CH₃–COOH ' }, { t: 'vinagre', b: false, cyan: false, small: true }]] }]);
    const chips = (0, src_1.slideVisual)('<div class="vchips"><span>2 × 6 <b>12</b></span><span>10 × 8 <b>80</b></span></div>');
    strict_1.default.equal(chips[0].kind, 'chips');
    strict_1.default.deepEqual(chips[0].kind === 'chips' && chips[0].chips.map((c) => c.map((r) => r.t).join('')), ['2 × 6 12', '10 × 8 80']);
    const fig = (0, src_1.slideVisual)('<svg class="vis" viewBox="0 0 90 72" style="max-width:135px"><circle r="1"/></svg><p class="vcap">3 fileiras de 4 = <b>12</b></p>');
    strict_1.default.equal(fig[0].kind, 'svg');
    strict_1.default.equal(fig[0].kind === 'svg' && fig[0].maxWidth, 135);
    strict_1.default.ok(fig[0].kind === 'svg' && !/style=|class=/.test(fig[0].svg));
    strict_1.default.deepEqual(fig[1], { kind: 'cap', runs: [{ t: '3 fileiras de 4 = ' }, { t: '12', b: true, cyan: false, small: false }] });
    strict_1.default.deepEqual((0, src_1.slideVisual)(''), []);
    strict_1.default.deepEqual((0, src_1.slideVisual)('<p>Só texto</p>'), [{ kind: 'text', text: 'Só texto' }]);
});
(0, node_test_1.test)('peças do protótipo: planeta 2D com anel e figurinha, cinza quando em breve; astronauta e ícones em SVG', () => {
    const cols = ['#8b5cff', '#24106a', '#d6c8ff', '#ff5fa2'];
    const p = (0, src_1.planetSvg)({ cols, orb: ['note'], ring: true });
    strict_1.default.match(p, /<ellipse[^>]+stroke="#d6c8ff"/);
    strict_1.default.match(p, new RegExp(`stop-color="${(0, src_1.protoShade)('#8b5cff', 0.4)}"`));
    strict_1.default.match(p, /<svg x="38" y="38" width="24" height="24"/);
    strict_1.default.doesNotMatch((0, src_1.planetSvg)({ cols, ring: false }), /<ellipse/);
    strict_1.default.match((0, src_1.planetSvg)({ cols, soon: true }), /stop-color="#8a8fa0"/);
    strict_1.default.equal((0, src_1.protoShade)('#808080', -0.5), '#404040');
    strict_1.default.match((0, src_1.astroSvg)({ mood: 'celebrate' }), /^<svg/);
    for (const k of ['fire', 'xp', 'tabHome', 'tabCourses', 'tabHangar', 'tabPrem', 'tabCfg', 'speaker', 'x', 'r', 'l', 'search'])
        strict_1.default.match(src_1.PROTO_ICONS[k], /^<svg/);
});
