"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const index_1 = require("../src/index");
const kart = '<svg class="kart" viewBox="0 0 100 100"><circle cx="5" cy="5" r="3" fill="url(#k_R)"/></svg>';
(0, node_test_1.default)('figura sem cor: as definições citadas entram no próprio desenho, uma vez só', () => {
    const v = (0, index_1.parseVisual)({ kind: 'SVG', svg: kart });
    strict_1.default.ok(v?.kind === 'svg' && v.svg.includes('id="k_R"') && !v.svg.includes('id="k_Y"'));
    strict_1.default.equal((0, index_1.withDefs)((0, index_1.withDefs)(kart)), (0, index_1.withDefs)(kart));
    strict_1.default.equal((0, index_1.withDefs)('<svg><path fill="url(#outra)"/></svg>'), '<svg><path fill="url(#outra)"/></svg>');
});
(0, node_test_1.default)('inglês no meio do texto: some da tela, fala com a outra voz e não confunde matriz', () => {
    strict_1.default.equal((0, index_1.withoutMarks)('Vermelho em inglês é [[red]].'), 'Vermelho em inglês é red.');
    strict_1.default.deepEqual((0, index_1.speechParts)('Vermelho em inglês é [[red]].'), [{ lang: 'pt-BR', text: 'Vermelho em inglês é' }, { lang: 'en-US', text: 'red' }]);
    strict_1.default.equal((0, index_1.withoutMarks)('O determinante de [[2, 1], [3, 4]] é…'), 'O determinante de [[2, 1], [3, 4]] é…');
    strict_1.default.equal((0, index_1.speechParts)('[[2, 1], [3, 4]]').length, 1);
});
(0, node_test_1.default)('figuras pela chave, com nome e tamanho', () => {
    strict_1.default.equal((0, index_1.tokenOf)('gato').text, 'gato');
    strict_1.default.ok((0, index_1.tokenOf)('gato').svg.includes('<defs>'));
    strict_1.default.deepEqual([(0, index_1.tokenOf)('bola@.38').scale, (0, index_1.tokenOf)('bola@.38').text], [0.38, 'bola bem menor']);
    strict_1.default.deepEqual((0, index_1.tokenOf)('GATO'), { text: 'GATO' });
    strict_1.default.deepEqual((0, index_1.tokenOf)(7), { text: '7' });
});
(0, node_test_1.default)('quadro da pergunta vira caixas simples', () => {
    strict_1.default.deepEqual((0, index_1.boardOf)('<div class="kname fr">BOM DIA,<br>VOVÓ</div>'), { t: 'text', text: 'BOM DIA,\nVOVÓ', look: 'card' });
    strict_1.default.deepEqual((0, index_1.boardOf)('<div class="klista"><b>LISTA</b>OVO<br>UVA</div>'), { t: 'text', text: 'LISTA\nOVO\nUVA', look: 'paper' });
    const g = (0, index_1.boardOf)(`<div class="kgrp" style="grid-template-columns:repeat(2,40px)"><span class="">${kart}</span><span class="out">${kart}</span></div>`);
    strict_1.default.ok(g?.t === 'grid' && g.cols === 2 && g.items[1]?.t === 'svg' && g.items[1].faded);
    const b = (0, index_1.boardOf)(`<div class="kbars"><b class="kbt">FRUTAS</b><div class="kbr"><div class="kbc"><span class="kbn">6</span><i style="height:50%"></i><span class="kbi">${kart}</span></div></div></div>`);
    strict_1.default.ok(b?.t === 'bars' && b.title === 'FRUTAS' && b.bars[0].value === '6' && b.bars[0].pct === 50);
    strict_1.default.deepEqual((0, index_1.boardOf)('<div class="knest"><div class=""><b>PAÍS</b><div class="on"><b>ESTADO</b></div></div></div>'), { t: 'nest', names: ['PAÍS', 'ESTADO'], on: 1 });
});
(0, node_test_1.default)('KTAP: a errada explica o que foi tocado, a certa avança', () => {
    const a = (0, index_1.activityOf)({ type: 'KTAP', rounds: [{ t: 'De dia', say: 'O que aparece de dia?', o: ['lua', 'sol'], ok: 'sol', fb: 'Isso! O sol.' }, { vis: '<div class="kname">ANA</div>', say: 'Quantas letras?', o: [2, 3], ok: 3, fb: 'São 3.' }] });
    strict_1.default.equal((0, index_1.openingSpeech)(a), 'O que aparece de dia?');
    let s = (0, index_1.pickChoice)(a, (0, index_1.startChoices)(), 0);
    strict_1.default.equal(a.steps[0].options[0].why, 'Essa é a lua.');
    strict_1.default.equal(a.steps[0].options[1].why, 'O sol.');
    strict_1.default.equal((0, index_1.nextChoice)(a, s).i, 0);
    s = (0, index_1.nextChoice)(a, (0, index_1.pickChoice)(a, s, 1));
    strict_1.default.equal(s.i, 1);
    strict_1.default.equal((0, index_1.nextChoice)(a, (0, index_1.pickChoice)(a, s, 1)).end, 'won');
});
(0, node_test_1.default)('KSORT: grupos na ordem do conteúdo e o item à parte', () => {
    const a = (0, index_1.activityOf)({ type: 'KSORT', ask: 'É duro?', b: ['DURO', 'MOLE'], items: [['colher', 0, 'É de metal.'], ['PANO', 1, 'Dobra.', 'Pano.'], ['x', 1, 'ok', 'Pense: dobra fácil?']] });
    strict_1.default.deepEqual(a.steps[0].options.map((o) => o.ok), [true, false]);
    strict_1.default.ok(a.steps[0].item.svg);
    strict_1.default.equal(a.steps[1].text, undefined);
    strict_1.default.equal(a.steps[2].text, 'Pense: dobra fácil?');
});
(0, node_test_1.default)('KLINE: ordem com letra repetida, peça intrusa e rodadas', () => {
    const a = (0, index_1.activityOf)({ type: 'KLINE', rounds: [{ seq: ['A', 'N', 'A'], say: 'Escreva Ana.', fb: 'Ana!' }, { seq: ['O', 'GATO'], x: ['VOA'], say: 'Monte.', fb: 'ok' }] });
    let s = (0, index_1.startLine)();
    const at = (t, skip = []) => a.rounds[s.r].pieces.findIndex((p, k) => p.text === t && !skip.includes(k));
    strict_1.default.notDeepEqual(a.rounds[0].pieces.map((p) => p.text), ['A', 'N', 'A']);
    s = (0, index_1.tapLine)(a, s, at('N'));
    strict_1.default.match((0, index_1.lineHint)(a, s), /vem depois/);
    for (const t of ['A', 'N', 'A'])
        s = (0, index_1.tapLine)(a, s, at(t, s.placed));
    strict_1.default.ok((0, index_1.lineRoundDone)(a, s));
    s = (0, index_1.nextLine)(a, s);
    s = (0, index_1.tapLine)(a, s, at('VOA'));
    strict_1.default.match((0, index_1.lineHint)(a, s), /não entra/);
});
(0, node_test_1.default)('KPAR: começa por qualquer lado, erro não prende e respostas iguais valem', () => {
    const a = (0, index_1.activityOf)({ type: 'KPAR', rounds: [{ t: 'Ligue', say: 'Ligue.', pairs: [['RED', 'VERMELHO'], ['CRIMSON', 'VERMELHO'], ['BLUE', 'AZUL']], en: true, fb: 'Muito bem!' }] });
    const R = a.rounds[0];
    const blue = R.right.findIndex((t) => t.text === 'AZUL');
    const reds = R.right.flatMap((t, k) => (t.text === 'VERMELHO' ? [k] : []));
    let s = (0, index_1.tapPair)(a, (0, index_1.tapPair)(a, (0, index_1.startPairs)(), 'right', blue), 'left', 0);
    strict_1.default.deepEqual(s.wrong, [0, blue]);
    for (const [l, r] of [[0, reds[1]], [1, reds[0]], [2, blue]])
        s = (0, index_1.tapPair)(a, (0, index_1.tapPair)(a, s, 'left', l), 'right', r);
    strict_1.default.ok((0, index_1.pairsRoundDone)(a, s));
});
(0, node_test_1.default)('questão com a figura dentro do HTML do protótipo vira quadro, mesmo marcada como SVG', () => {
    const v = (0, index_1.parseVisual)({ kind: 'SVG', svg: `<div class="krobo" style="grid-template-columns:repeat(2,1fr)"><i class="  rb ">${kart}</i><i class="   "></i><i class="st   ">${kart}</i><i class="   "></i></div>` });
    strict_1.default.ok(v?.kind === 'board' && v.board.t === 'grid' && v.board.cols === 2 && v.board.items.filter(Boolean).length === 2);
    strict_1.default.deepEqual(v.board.t === 'grid' && v.board.marks, [2]);
    const sum = (0, index_1.parseVisual)({ kind: 'SVG', svg: `<div class="kaddv">${kart}<b class="kop">+</b>${kart}</div>` });
    strict_1.default.ok(sum?.kind === 'board' && sum.board.t === 'row' && sum.board.items.length === 3);
    const seq = (0, index_1.parseVisual)({ kind: 'SVG', svg: `<div class="kseq"><span>${kart}</span><span class="q">?</span></div>` });
    strict_1.default.ok(seq?.kind === 'board' && seq.board.t === 'row' && seq.board.items[1].t === 'text');
    strict_1.default.equal((0, index_1.parseVisual)({ kind: 'HTML', html: '<div class="kname">ANA</div>' })?.kind, 'board');
    strict_1.default.equal((0, index_1.parseVisual)({ kind: 'HTML', html: '<b>Ana · chefe</b>“oi”' })?.kind, 'text');
});
