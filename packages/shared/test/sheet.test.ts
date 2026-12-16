import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cellValue, characterArt, moodOf, pieSlices, sceneLabel, sheetView } from '../src';

const D = [['Mês', 'Valor', 'Taxa'], ['Jan', '2500', '0,25'], ['Fev', '1500', 'x'], ['Total', '=SOMA(B2:B3)', '']];
const calc = (f: string, data = D) => cellValue([...data, [f]], 0, data.length);

test('fórmulas em português, com a precedência do Excel', () => {
  assert.equal(calc('=SOMA(B2:B3)'), 4000);
  assert.equal(calc('=MÉDIA(B2:B3)'), 2000);
  assert.equal(calc('=MÁXIMO(B2:B3)'), 2500);
  assert.equal(calc('=CONT.VALORES(C2:C4)'), 2);
  assert.equal(calc('=CONT.NÚM(C2:C4)'), 1);
  assert.equal(calc('=10+20/2'), 20);
  assert.equal(calc('=(10+20)/2'), 15);
  assert.equal(calc('=B4-B2'), 1500, 'fórmula que usa outra fórmula');
  assert.equal(calc('=1/0'), '#DIV/0!');
  assert.equal(calc('=A2+1'), '#VALOR!');
  assert.equal(calc('=SOMAR(B2:B3)'), '#NOME?');
  assert.equal(calc('=A5'), '#REF!', 'referência circular não trava');
  assert.equal(calc('SOMA(B2:B3)'), 'SOMA(B2:B3)', 'sem o igual é texto');
});

test('número que não cabe vira #####; com a coluna larga aparece', () => {
  const data = [['Cliente', 'Faturamento'], ['Alfa', '1250000']];
  assert.match(sheetView({ data, cw: { B: 4 } }).rows[1].cells[1].text, /^#+$/);
  assert.equal(sheetView({ data, cw: { B: 11 } }).rows[1].cells[1].text, '1250000');
});

test('destaque, seleção, fórmula da célula, formato, filtro e arquivo', () => {
  const v = sheetView({ data: D, sel: 'B4', hl: { 'B2:B3': 'rg', B4: 'ok' }, style: { 'A1:C1': { b: true }, B2: { fmt: 'moeda' }, C2: { fmt: 'pct' } }, file: { name: 'Vendas', fmt: 'pdf', saved: true } });
  assert.deepEqual(v.formula, { ref: 'B4', text: '=SOMA(B2:B3)' });
  assert.deepEqual([v.rows[1].cells[1].mark, v.rows[3].cells[1].mark, v.rows[3].cells[1].selected, v.rows[0].cells[0].bold], ['range', 'ok', true, true]);
  assert.deepEqual([v.rows[1].cells[1].text, v.rows[1].cells[2].text, v.rows[3].cells[1].text], ['R$ 2.500,00', '25%', '4000']);
  assert.equal(v.file?.name, 'Vendas.pdf');
  assert.deepEqual(sheetView({ data: D, flt: ['A', 'Fev'] }).rows.map((r) => r.n), [1, 3]);
});

test('gráfico: ignora o cabeçalho, e as fatias fecham a pizza', () => {
  const c = sheetView({ data: D, chart: { type: 'pie', rg: 'A1:B3', title: 'T', lab: true } }).chart!;
  assert.deepEqual(c.items.map((i) => [i.label, i.share]), [['Jan', 0.625], ['Fev', 0.375]]);
  assert.equal(pieSlices(c.items).length, 2);
  const bars = sheetView({ data: D, chart: { type: 'col', rg: 'A1:B3', col: 0 } }).chart!.items.map((i) => i.color);
  assert.notEqual(bars[0], bars[1], 'só a coluna em destaque tem cor');
});

test('personagens: humor pela satisfação, desenho e rótulo', () => {
  assert.deepEqual([90, 50, 20, undefined].map(moodOf), ['happy', 'unsure', 'upset', 'neutral']);
  assert.match(characterArt('ana', 'happy')!, /^<svg viewBox="14 0 112 112"/);
  assert.equal(characterArt('ninguem'), null);
  assert.equal(sceneLabel({ who: 'pedro' }), 'Pedro · coordenador de vendas');
  assert.equal(sceneLabel({ who: 'ana', label: 'Ana · ao telefone' }), 'Ana · ao telefone');
});
