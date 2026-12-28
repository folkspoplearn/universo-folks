"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const src_1 = require("../src");
const round = (n) => ({ q: 'E agora?', ini: `c${n}`, fala: 'Oi', opts: [['Certa', `c${n}ok`, 'Deu.', 1], ['Errada', `c${n}no`, 'Não deu.', 0]] });
const scene = (n = 2) => (0, src_1.activityOf)({ type: 'CENA', who: 'Nina', rounds: Array.from({ length: n }, (_, i) => round(i)) });
const choose = (a, s, ok) => (0, src_1.pickScene)(a, s, a.rounds[s.r].options.findIndex((o) => o.ok === ok));
(0, node_test_1.test)('cena: errar mostra a consequência, volta no tempo e não conclui', () => {
    const a = scene();
    strict_1.default.deepEqual([...a.scenes].sort(), ['c0', 'c0no', 'c0ok', 'c1', 'c1no', 'c1ok']);
    let s = choose(a, (0, src_1.startScene)(), false);
    strict_1.default.equal((0, src_1.sceneShown)(a, s), 'c0no');
    strict_1.default.equal((0, src_1.nextScene)(a, s), s); // com a errada não avança
    strict_1.default.equal(choose(a, s, true), s); // precisa voltar antes de escolher outra
    s = (0, src_1.rewindScene)(a, s);
    strict_1.default.equal((0, src_1.sceneShown)(a, s), 'c0');
    strict_1.default.equal(s.tried.length, 1);
    s = choose(a, s, true);
    strict_1.default.equal(s.done, false);
    s = choose(a, (0, src_1.nextScene)(a, s), true);
    strict_1.default.equal((0, src_1.sceneShown)(a, s), 'c1ok');
    strict_1.default.equal(s.done, true);
});
(0, node_test_1.test)('cena sem opção certa ou com nome de imagem estranho não abre', () => {
    strict_1.default.equal((0, src_1.activityOf)({ type: 'CENA', rounds: [{ ...round(0), opts: [['a', 'x', '', 0], ['b', 'y', '', 0]] }] }), null);
    strict_1.default.equal((0, src_1.activityOf)({ type: 'CENA', rounds: [{ ...round(0), ini: '../../etc' }] }), null);
    strict_1.default.equal((0, src_1.activityOf)({ type: 'SIM', sim: 'a,b' }), null);
});
const media = { controls: [{ key: 'a', label: 'A', labels: ['0', '1', '2'], start: 1 }, { key: 'b', label: 'B', labels: ['x', 'y'], start: 0 }], frames: { '1,0': { msg: 'início' }, '2,1': { msg: 'fim' } } };
(0, node_test_1.test)('simulador: o resultado acompanha o arraste, e o ajuste só conta ao soltar', () => {
    let s = (0, src_1.startLiveSim)(media);
    strict_1.default.equal((0, src_1.simFrameOf)(media, s).msg, 'início');
    s = (0, src_1.slideLiveSim)(media, (0, src_1.slideLiveSim)(media, s, 0, 0), 0, 9);
    strict_1.default.deepEqual([s.at, s.moves], [[2, 0], 0]);
    s = (0, src_1.settleLiveSim)(s);
    strict_1.default.equal(s.moves, 1);
    strict_1.default.equal((0, src_1.settleLiveSim)(s), s); // soltar sem mudar não conta
    s = (0, src_1.settleLiveSim)((0, src_1.slideLiveSim)(media, s, 1, 1));
    strict_1.default.deepEqual([(0, src_1.simFrameOf)(media, s).msg, s.moves], ['fim', 2]);
});
(0, node_test_1.test)('gráfico: escapa o texto, ignora cor estranha e aguenta tudo zero', () => {
    const svg = (0, src_1.simChartSvg)({ type: 'bar', bars: [{ l: '<b>x</b>', v: 0, c: '"/><script>' }, { l: 'y', v: 1234.56 }] });
    strict_1.default.ok(!svg.includes('<script') && !svg.includes('<b>') && svg.includes('1.234,6'));
    strict_1.default.ok(!(0, src_1.simChartSvg)({ type: 'line', pts: [0, 0], ticks: [[0, 'hoje']] }).includes('NaN'));
    strict_1.default.equal((0, src_1.simChartSvg)({ type: 'pizza' }), '');
});
