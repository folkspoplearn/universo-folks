"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const src_1 = require("../src");
const D = [['Mês', 'Valor', 'Taxa'], ['Jan', '2500', '0,25'], ['Fev', '1500', 'x'], ['Total', '=SOMA(B2:B3)', '']];
const calc = (f, data = D) => (0, src_1.cellValue)([...data, [f]], 0, data.length);
(0, node_test_1.test)('fórmulas em português, com a precedência do Excel', () => {
    strict_1.default.equal(calc('=SOMA(B2:B3)'), 4000);
    strict_1.default.equal(calc('=MÉDIA(B2:B3)'), 2000);
    strict_1.default.equal(calc('=MÁXIMO(B2:B3)'), 2500);
    strict_1.default.equal(calc('=CONT.VALORES(C2:C4)'), 2);
    strict_1.default.equal(calc('=CONT.NÚM(C2:C4)'), 1);
    strict_1.default.equal(calc('=10+20/2'), 20);
    strict_1.default.equal(calc('=(10+20)/2'), 15);
    strict_1.default.equal(calc('=B4-B2'), 1500, 'fórmula que usa outra fórmula');
    strict_1.default.equal(calc('=1/0'), '#DIV/0!');
    strict_1.default.equal(calc('=A2+1'), '#VALOR!');
    strict_1.default.equal(calc('=SOMAR(B2:B3)'), '#NOME?');
    strict_1.default.equal(calc('=A5'), '#REF!', 'referência circular não trava');
    strict_1.default.equal(calc('SOMA(B2:B3)'), 'SOMA(B2:B3)', 'sem o igual é texto');
});
(0, node_test_1.test)('número que não cabe vira #####; com a coluna larga aparece', () => {
    const data = [['Cliente', 'Faturamento'], ['Alfa', '1250000']];
    strict_1.default.match((0, src_1.sheetView)({ data, cw: { B: 4 } }).rows[1].cells[1].text, /^#+$/);
    strict_1.default.equal((0, src_1.sheetView)({ data, cw: { B: 11 } }).rows[1].cells[1].text, '1250000');
});
(0, node_test_1.test)('destaque, seleção, fórmula da célula, formato, filtro e arquivo', () => {
    const v = (0, src_1.sheetView)({ data: D, sel: 'B4', hl: { 'B2:B3': 'rg', B4: 'ok' }, style: { 'A1:C1': { b: true }, B2: { fmt: 'moeda' }, C2: { fmt: 'pct' } }, file: { name: 'Vendas', fmt: 'pdf', saved: true } });
    strict_1.default.deepEqual(v.formula, { ref: 'B4', text: '=SOMA(B2:B3)' });
    strict_1.default.deepEqual([v.rows[1].cells[1].mark, v.rows[3].cells[1].mark, v.rows[3].cells[1].selected, v.rows[0].cells[0].bold], ['range', 'ok', true, true]);
    strict_1.default.deepEqual([v.rows[1].cells[1].text, v.rows[1].cells[2].text, v.rows[3].cells[1].text], ['R$ 2.500,00', '25%', '4000']);
    strict_1.default.equal(v.file?.name, 'Vendas.pdf');
    strict_1.default.deepEqual((0, src_1.sheetView)({ data: D, flt: ['A', 'Fev'] }).rows.map((r) => r.n), [1, 3]);
});
(0, node_test_1.test)('gráfico: ignora o cabeçalho, e as fatias fecham a pizza', () => {
    const c = (0, src_1.sheetView)({ data: D, chart: { type: 'pie', rg: 'A1:B3', title: 'T', lab: true } }).chart;
    strict_1.default.deepEqual(c.items.map((i) => [i.label, i.share]), [['Jan', 0.625], ['Fev', 0.375]]);
    strict_1.default.equal((0, src_1.pieSlices)(c.items).length, 2);
    const bars = (0, src_1.sheetView)({ data: D, chart: { type: 'col', rg: 'A1:B3', col: 0 } }).chart.items.map((i) => i.color);
    strict_1.default.notEqual(bars[0], bars[1], 'só a coluna em destaque tem cor');
});
(0, node_test_1.test)('personagens: humor pela satisfação, desenho e rótulo', () => {
    strict_1.default.deepEqual([90, 50, 20, undefined].map(src_1.moodOf), ['happy', 'unsure', 'upset', 'neutral']);
    strict_1.default.match((0, src_1.characterArt)('ana', 'happy'), /^<svg viewBox="14 0 112 112"/);
    strict_1.default.equal((0, src_1.characterArt)('ninguem'), null);
    strict_1.default.equal((0, src_1.sceneLabel)({ who: 'pedro' }), 'Pedro · coordenador de vendas');
    strict_1.default.equal((0, src_1.sceneLabel)({ who: 'ana', label: 'Ana · ao telefone' }), 'Ana · ao telefone');
});
