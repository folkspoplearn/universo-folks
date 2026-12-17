"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const src_1 = require("../src");
const D = [['Gasto', 'Valor'], ['Aluguel', '1200'], ['Mercado', '650'], ['Total', '=SOMA(B2:B3)']];
function play(raw, ...actions) {
    const t = (0, src_1.sheetTaskOf)({ tools: [], rows: 6, cols: 3, data: D, steps: [{ t: 'x', ok: { sel: 'C6' } }], ...raw });
    return { t, s: actions.reduce((s, a) => (0, src_1.sheetAct)(t, s, a), (0, src_1.startSheet)(t)) };
}
const cell = (ref) => ({ do: 'cell', ref });
const type = (text) => ({ do: 'type', text });
const tool = (id) => ({ do: 'tool', id });
const ok = { do: 'commit' };
(0, node_test_1.test)('digitar, confirmar e recalcular: o passo só conta ao confirmar', () => {
    const raw = { steps: [{ t: 'a', ok: { res: { B2: 1300, B4: 1950 } } }] };
    strict_1.default.equal((0, src_1.sheetFinished)(...Object.values(play(raw, cell('B2'), type('1300')))), false);
    const { t, s } = play(raw, cell('B2'), type('1300'), ok);
    strict_1.default.ok((0, src_1.sheetFinished)(t, s));
});
(0, node_test_1.test)('fórmula montada tocando nas células, com parêntese fechado sozinho', () => {
    const { t, s } = play({ data: D.slice(0, 3), steps: [{ t: 'a', ok: { fx: { B5: ['SOMA', 'B2', 'B3'] }, res: { B5: 1850 } } }] }, cell('B5'), type('=SOMA('), cell('B2'), { do: 'chip', text: ':' }, cell('B4'), cell('B3'), ok);
    strict_1.default.equal((0, src_1.barText)(s), '=SOMA(B2:B3)');
    strict_1.default.ok((0, src_1.sheetFinished)(t, s));
});
(0, node_test_1.test)('AutoSoma pula a linha vazia e espera a confirmação', () => {
    const { s } = play({ data: D.slice(0, 3) }, cell('B5'), tool('asum'));
    strict_1.default.equal(s.draft, '=SOMA(B2:B3)');
});
(0, node_test_1.test)('inserir e excluir linha e coluna ajusta as fórmulas; desfazer volta', () => {
    const ins = play({}, cell('A3'), tool('insr')).s;
    strict_1.default.equal(ins.data[4][1], '=SOMA(B2:B4)');
    const del = play({}, cell('A3'), tool('delr')).s;
    strict_1.default.equal(del.data[2][1], '=SOMA(B2:B2)');
    strict_1.default.equal(play({}, cell('B1'), tool('insc')).s.data[3][2], '=SOMA(C2:C3)');
    strict_1.default.deepEqual(play({}, cell('A3'), tool('insr'), tool('undo')).s.data, play({}).s.data);
});
(0, node_test_1.test)('intervalo, estilo, formato e largura', () => {
    const { t, s } = play({ steps: [{ t: 'a', ok: { sel: 'B2:B4' } }, { t: 'b', ok: { fmt: { 'B2:B4': 'moeda' }, st: { 'B2:B4': { b: true } } } }] }, cell('B4'), tool('rng'), cell('B2'), tool('moeda'), tool('b'));
    strict_1.default.ok((0, src_1.sheetFinished)(t, s));
    strict_1.default.equal((0, src_1.simView)(t, s).rows[1].cells[1].text, 'R$ 1.200,00');
    const narrow = play({ data: [['x'], ['1250000']], cw: { A: 4 } }, cell('A2'));
    strict_1.default.match((0, src_1.simView)(narrow.t, narrow.s).rows[1].cells[0].text, /^#+$/);
    strict_1.default.equal((0, src_1.simView)(narrow.t, (0, src_1.sheetAct)(narrow.t, narrow.s, tool('cwa'))).rows[1].cells[0].text, '1250000');
});
(0, node_test_1.test)('classificar leva a linha inteira e não mexe no cabeçalho', () => {
    const { t, s } = play({ data: [['N', 'V'], ['b', '1'], ['a', '10'], ['c', '9']], steps: [{ t: 'a', ok: { sorted: ['B', 'desc', 2, 4] } }] }, cell('B3'), tool('za'));
    strict_1.default.ok((0, src_1.sheetFinished)(t, s));
    strict_1.default.deepEqual(s.data.slice(0, 4).map((r) => r[0]), ['N', 'a', 'c', 'b']);
});
(0, node_test_1.test)('filtro: valores da coluna, escolher e limpar', () => {
    const steps = [{ t: 'a', ok: { flt: ['A', 'Mercado'] } }, { t: 'b', ok: { flt: null, did: 'fv' } }];
    const on = play({ steps }, tool('flt'), cell('A1'));
    strict_1.default.deepEqual((0, src_1.filterValues)(on.s).values, ['Aluguel', 'Mercado', 'Total']);
    const one = (0, src_1.sheetAct)(on.t, on.s, { do: 'filter', value: 'Mercado' });
    strict_1.default.equal(one.step, 1);
    strict_1.default.deepEqual((0, src_1.simView)(on.t, one).rows.map((r) => r.n), [1, 3]);
    strict_1.default.ok((0, src_1.sheetFinished)(on.t, (0, src_1.sheetAct)(on.t, one, { do: 'filter', value: null })));
});
(0, node_test_1.test)('salvar: nome e formato; uma cópia em PDF exige salvar de novo', () => {
    const steps = [{ t: 'a', ok: { saved: true, fname: ['controle', 'gastos'], ffmt: 'xlsx' } }, { t: 'b', ok: { saved: true, ffmt: 'pdf' } }];
    const one = play({ tools: ['file'], steps }, { do: 'save', name: 'Controle-Gastos.xlsx', fmt: 'xlsx' });
    strict_1.default.equal(one.s.step, 1);
    strict_1.default.ok((0, src_1.sheetFinished)(one.t, (0, src_1.sheetAct)(one.t, one.s, { do: 'save', name: 'Controle-Gastos', fmt: 'pdf' })));
});
(0, node_test_1.test)('congelar, imprimir e gráfico', () => {
    strict_1.default.equal(play({}, cell('B2'), { do: 'freeze', mode: 'cell' }).s.frz, 'both');
    const wide = play({ data: [['a', 'b', 'c', 'd', 'e']], cols: 5 }).s;
    strict_1.default.equal((0, src_1.printPreview)(wide).pages, 2);
    strict_1.default.equal((0, src_1.printPreview)({ ...wide, print: { or: 'paisagem', fit: false } }).pages, 1);
    const { t, s } = play({ steps: [{ t: 'a', ok: { chart: 'pie', crange: 'A1:B3', ctitle: 'orcamento', clab: true, ccol: true } }] }, cell('A1'), tool('rng'), cell('B3'), tool('pie'), { do: 'chartTitle', text: 'Orçamento do mês' }, { do: 'chartLabels' }, { do: 'chartColor' });
    strict_1.default.ok((0, src_1.sheetFinished)(t, s));
    strict_1.default.equal((0, src_1.simView)(t, s).chart.items.length, 2);
});
(0, node_test_1.test)('datas somam dias, e número com espaço na frente é texto', () => {
    const { t, s } = play({ data: [['Início', '03/11/2025'], ['Dias', '5'], ['Fim', ''], ['x', ' 120']], style: { B3: { fmt: 'data' } }, steps: [{ t: 'a', ok: { res: { B3: 45969 } } }, { t: 'b', ok: { type: { B4: 'numero' } } }] }, cell('B3'), type('=B1+B2'), ok);
    strict_1.default.equal((0, src_1.simView)(t, s).rows[2].cells[1].text, '08/11/2025');
    strict_1.default.equal(s.step, 1);
    strict_1.default.ok((0, src_1.sheetFinished)(t, [cell('B4'), type('120'), ok].reduce((x, a) => (0, src_1.sheetAct)(t, x, a), s)));
});
