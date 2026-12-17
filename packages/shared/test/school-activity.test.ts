import test from 'node:test';
import assert from 'node:assert/strict';
import { activityOf, boardOf, lineHint, lineRoundDone, nextChoice, nextLine, openingSpeech, pairsRoundDone, parseVisual, pickChoice, speechParts, startChoices, startLine, startPairs, tapLine, tapPair, tokenOf, withDefs, withoutMarks, type ChoicesActivity, type LineActivity, type PairsActivity } from '../src/index';

const kart = '<svg class="kart" viewBox="0 0 100 100"><circle cx="5" cy="5" r="3" fill="url(#k_R)"/></svg>';

test('figura sem cor: as definições citadas entram no próprio desenho, uma vez só', () => {
  const v = parseVisual({ kind: 'SVG', svg: kart });
  assert.ok(v?.kind === 'svg' && v.svg.includes('id="k_R"') && !v.svg.includes('id="k_Y"'));
  assert.equal(withDefs(withDefs(kart)), withDefs(kart));
  assert.equal(withDefs('<svg><path fill="url(#outra)"/></svg>'), '<svg><path fill="url(#outra)"/></svg>');
});

test('inglês no meio do texto: some da tela, fala com a outra voz e não confunde matriz', () => {
  assert.equal(withoutMarks('Vermelho em inglês é [[red]].'), 'Vermelho em inglês é red.');
  assert.deepEqual(speechParts('Vermelho em inglês é [[red]].'), [{ lang: 'pt-BR', text: 'Vermelho em inglês é' }, { lang: 'en-US', text: 'red' }]);
  assert.equal(withoutMarks('O determinante de [[2, 1], [3, 4]] é…'), 'O determinante de [[2, 1], [3, 4]] é…');
  assert.equal(speechParts('[[2, 1], [3, 4]]').length, 1);
});

test('figuras pela chave, com nome e tamanho', () => {
  assert.equal(tokenOf('gato').text, 'gato');
  assert.ok(tokenOf('gato').svg!.includes('<defs>'));
  assert.deepEqual([tokenOf('bola@.38').scale, tokenOf('bola@.38').text], [0.38, 'bola bem menor']);
  assert.deepEqual(tokenOf('GATO'), { text: 'GATO' });
  assert.deepEqual(tokenOf(7), { text: '7' });
});

test('quadro da pergunta vira caixas simples', () => {
  assert.deepEqual(boardOf('<div class="kname fr">BOM DIA,<br>VOVÓ</div>'), { t: 'text', text: 'BOM DIA,\nVOVÓ', look: 'card' });
  assert.deepEqual(boardOf('<div class="klista"><b>LISTA</b>OVO<br>UVA</div>'), { t: 'text', text: 'LISTA\nOVO\nUVA', look: 'paper' });
  const g = boardOf(`<div class="kgrp" style="grid-template-columns:repeat(2,40px)"><span class="">${kart}</span><span class="out">${kart}</span></div>`);
  assert.ok(g?.t === 'grid' && g.cols === 2 && g.items[1]?.t === 'svg' && g.items[1].faded);
  const b = boardOf(`<div class="kbars"><b class="kbt">FRUTAS</b><div class="kbr"><div class="kbc"><span class="kbn">6</span><i style="height:50%"></i><span class="kbi">${kart}</span></div></div></div>`);
  assert.ok(b?.t === 'bars' && b.title === 'FRUTAS' && b.bars[0].value === '6' && b.bars[0].pct === 50);
  assert.deepEqual(boardOf('<div class="knest"><div class=""><b>PAÍS</b><div class="on"><b>ESTADO</b></div></div></div>'), { t: 'nest', names: ['PAÍS', 'ESTADO'], on: 1 });
});

test('KTAP: a errada explica o que foi tocado, a certa avança', () => {
  const a = activityOf({ type: 'KTAP', rounds: [{ t: 'De dia', say: 'O que aparece de dia?', o: ['lua', 'sol'], ok: 'sol', fb: 'Isso! O sol.' }, { vis: '<div class="kname">ANA</div>', say: 'Quantas letras?', o: [2, 3], ok: 3, fb: 'São 3.' }] }) as ChoicesActivity;
  assert.equal(openingSpeech(a), 'O que aparece de dia?');
  let s = pickChoice(a, startChoices(), 0);
  assert.equal(a.steps[0].options[0].why, 'Essa é a lua.');
  assert.equal(a.steps[0].options[1].why, 'O sol.');
  assert.equal(nextChoice(a, s).i, 0);
  s = nextChoice(a, pickChoice(a, s, 1));
  assert.equal(s.i, 1);
  assert.equal(nextChoice(a, pickChoice(a, s, 1)).end, 'won');
});

test('KSORT: grupos na ordem do conteúdo e o item à parte', () => {
  const a = activityOf({ type: 'KSORT', ask: 'É duro?', b: ['DURO', 'MOLE'], items: [['colher', 0, 'É de metal.'], ['PANO', 1, 'Dobra.', 'Pano.'], ['x', 1, 'ok', 'Pense: dobra fácil?']] }) as ChoicesActivity;
  assert.deepEqual(a.steps[0].options.map((o) => o.ok), [true, false]);
  assert.ok(a.steps[0].item!.svg);
  assert.equal(a.steps[1].text, undefined);
  assert.equal(a.steps[2].text, 'Pense: dobra fácil?');
});

test('KLINE: ordem com letra repetida, peça intrusa e rodadas', () => {
  const a = activityOf({ type: 'KLINE', rounds: [{ seq: ['A', 'N', 'A'], say: 'Escreva Ana.', fb: 'Ana!' }, { seq: ['O', 'GATO'], x: ['VOA'], say: 'Monte.', fb: 'ok' }] }) as LineActivity;
  let s = startLine();
  const at = (t: string, skip: number[] = []) => a.rounds[s.r].pieces.findIndex((p, k) => p.text === t && !skip.includes(k));
  assert.notDeepEqual(a.rounds[0].pieces.map((p) => p.text), ['A', 'N', 'A']);
  s = tapLine(a, s, at('N'));
  assert.match(lineHint(a, s), /vem depois/);
  for (const t of ['A', 'N', 'A']) s = tapLine(a, s, at(t, s.placed));
  assert.ok(lineRoundDone(a, s));
  s = nextLine(a, s);
  s = tapLine(a, s, at('VOA'));
  assert.match(lineHint(a, s), /não entra/);
});

test('KPAR: começa por qualquer lado, erro não prende e respostas iguais valem', () => {
  const a = activityOf({ type: 'KPAR', rounds: [{ t: 'Ligue', say: 'Ligue.', pairs: [['RED', 'VERMELHO'], ['CRIMSON', 'VERMELHO'], ['BLUE', 'AZUL']], en: true, fb: 'Muito bem!' }] }) as PairsActivity;
  const R = a.rounds[0];
  const blue = R.right.findIndex((t) => t.text === 'AZUL');
  const reds = R.right.flatMap((t, k) => (t.text === 'VERMELHO' ? [k] : []));
  let s = tapPair(a, tapPair(a, startPairs(), 'right', blue), 'left', 0);
  assert.deepEqual(s.wrong, [0, blue]);
  for (const [l, r] of [[0, reds[1]], [1, reds[0]], [2, blue]]) s = tapPair(a, tapPair(a, s, 'left', l), 'right', r);
  assert.ok(pairsRoundDone(a, s));
});

test('questão com a figura dentro do HTML do protótipo vira quadro, mesmo marcada como SVG', () => {
  const v = parseVisual({ kind: 'SVG', svg: `<div class="krobo" style="grid-template-columns:repeat(2,1fr)"><i class="  rb ">${kart}</i><i class="   "></i><i class="st   ">${kart}</i><i class="   "></i></div>` });
  assert.ok(v?.kind === 'board' && v.board.t === 'grid' && v.board.cols === 2 && v.board.items.filter(Boolean).length === 2);
  assert.deepEqual(v.board.t === 'grid' && v.board.marks, [2]);
  const sum = parseVisual({ kind: 'SVG', svg: `<div class="kaddv">${kart}<b class="kop">+</b>${kart}</div>` });
  assert.ok(sum?.kind === 'board' && sum.board.t === 'row' && sum.board.items.length === 3);
  const seq = parseVisual({ kind: 'SVG', svg: `<div class="kseq"><span>${kart}</span><span class="q">?</span></div>` });
  assert.ok(seq?.kind === 'board' && seq.board.t === 'row' && seq.board.items[1].t === 'text');
  assert.equal(parseVisual({ kind: 'HTML', html: '<div class="kname">ANA</div>' })?.kind, 'board');
  assert.equal(parseVisual({ kind: 'HTML', html: '<b>Ana · chefe</b>“oi”' })?.kind, 'text');
});
