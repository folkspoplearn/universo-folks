"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_fs_1 = require("node:fs");
const node_test_1 = require("node:test");
const src_1 = require("../src");
const right = (a, i) => a.steps[i].options.findIndex((o) => o.ok);
(0, node_test_1.test)('classificar: a errada explica e deixa tentar de novo; só a certa avança', () => {
    const a = (0, src_1.activityOf)({ type: 'SORTG', groups: ['Fato', 'Impacto'], items: [['Veio sem revisão', 0, 'O que aconteceu.'], ['Atrasou o envio', 1, 'O que gerou.']] });
    let s = (0, src_1.pickChoice)(a, (0, src_1.startChoices)(), 1);
    strict_1.default.equal((0, src_1.choiceSettled)(a, s), false);
    strict_1.default.equal((0, src_1.nextChoice)(a, s), s);
    s = (0, src_1.nextChoice)(a, (0, src_1.pickChoice)(a, s, 0));
    strict_1.default.equal(s.i, 1);
    s = (0, src_1.nextChoice)(a, (0, src_1.pickChoice)(a, s, 1));
    strict_1.default.equal(s.end, 'won');
});
(0, node_test_1.test)('frases por partes: monta o texto no fim da rodada, e a certa não fica sempre em primeiro', () => {
    const round = (n) => ({ ctx: `Situação ${n}`, slots: [['A', [`boa ${n}`, 'x', 'y'], ['sim', 'não', 'não']], ['B', [`fim ${n}`, 'x', 'y'], ['sim', 'não', 'não']]], fb: 'ok' });
    const a = (0, src_1.activityOf)({ type: 'SLOTS', sep: ' → ', outLab: 'PEDIDO', rounds: [1, 2, 3, 4].map(round) });
    strict_1.default.ok(a.steps.some((_s, i) => right(a, i) !== 0));
    let s = (0, src_1.nextChoice)(a, (0, src_1.pickChoice)(a, (0, src_1.startChoices)(), right(a, 0)));
    strict_1.default.equal((0, src_1.builtText)(a, s), null);
    s = (0, src_1.pickChoice)(a, s, right(a, 1));
    strict_1.default.deepEqual((0, src_1.builtText)(a, s), { label: 'PEDIDO', text: 'boa 1 → fim 1' });
});
(0, node_test_1.test)('medidor: toda escolha conta e o final depende da meta', () => {
    const a = (0, src_1.activityOf)({ type: 'MEDIDOR', unit: 'Confiança', start: 40, goal: 60, step: 'DIA', ev: [['um', [['bom', 20, ''], ['ruim', -20, '']]]], lose: 'de novo' });
    const end = (good) => (0, src_1.nextChoice)(a, (0, src_1.pickChoice)(a, (0, src_1.startChoices)(), a.steps[0].options.findIndex((o) => o.ok === good)));
    strict_1.default.equal(end(true).end, 'won');
    strict_1.default.equal(end(false).end, 'lost');
    strict_1.default.equal((0, src_1.metersOf)(a, (0, src_1.pickChoice)(a, (0, src_1.startChoices)(), right(a, 0)))[0].value, 60);
});
(0, node_test_1.test)('indicadores da ligação: precisa dos três na meta', () => {
    const a = (0, src_1.activityOf)({ type: 'KPI', meta: { tma: 300, fcr: 80, nps: 8.5 }, calls: [{ c: 'x', o: [['boa', 210, true, 9, '', 'g'], ['lenta', 480, true, 9, '', 'b']] }] });
    const lenta = (0, src_1.pickChoice)(a, (0, src_1.startChoices)(), a.steps[0].options.findIndex((o) => o.text === 'lenta'));
    strict_1.default.equal((0, src_1.metersOf)(a, (0, src_1.startChoices)())[0].text, 'meta até 5min00');
    strict_1.default.deepEqual((0, src_1.metersOf)(a, lenta).map((m) => m.ok), [false, true, true]);
    strict_1.default.equal((0, src_1.nextChoice)(a, lenta).end, 'lost');
});
(0, node_test_1.test)('conversa: segue as falas até um final, e conversa quebrada não entra', () => {
    const n = { a: { say: 'Oi', opts: [['Olá', 'f', 'g', 'cuidado'], ['Quê?', 'r', 'b', 'frio']] }, f: { say: 'Obrigada', end: 'g' }, r: { say: 'Tchau', end: 'b' } };
    const a = (0, src_1.activityOf)({ id: 'dialog', dlg: { start: 'a', who: 'Ana', cast: 'ana', role: 'cliente', ctx: 'x', call: true, n } });
    strict_1.default.equal(a.label, 'Ana · ao telefone');
    const s = (0, src_1.answerDialog)(a, (0, src_1.startDialog)(a), a.nodes.a.options.findIndex((o) => o.to === 'f'));
    strict_1.default.equal((0, src_1.dialogEnd)(a, s), 'g');
    strict_1.default.equal((0, src_1.activityOf)({ type: 'CHAT', dlg: { start: 'a', n: { a: { say: 'Oi', opts: [['Olá', 'sumiu', 'g', '']] } } } }), null);
});
(0, node_test_1.test)('simulador de planilha: o pedido do visual vira a fala do personagem', () => {
    const visual = { kind: 'HTML', html: '<div class="dlgctx"><b>Marcos · gerente</b>“Calcula o lucro.”</div>' };
    const simulator = { id: 'excel', requestedBy: 'marcos', data: [['a']], steps: [{ t: 'x', ok: { sel: 'A1' } }] };
    const r = (0, src_1.simulatorActivityOf)({ simulator, visual });
    strict_1.default.ok(r.hideVisual && r.activity.kind === 'sheet');
    strict_1.default.deepEqual(r.activity.kind === 'sheet' && r.activity.task.who, { cast: 'marcos', label: 'Marcos · gerente', ask: 'Calcula o lucro.' });
    strict_1.default.equal((0, src_1.simulatorActivityOf)({ simulator }).hideVisual, false);
    strict_1.default.equal(JSON.stringify((0, src_1.parseVisual)(visual)).includes('gerente: “Calcula'), true);
});
(0, node_test_1.test)('ordem: nunca começa pronta e só aceita a próxima certa', () => {
    const a = (0, src_1.activityOf)({ type: 'ORDEM', list: ['um', 'dois', 'três'], fb: '' });
    strict_1.default.notDeepEqual(a.pieces, a.answer);
    let s = (0, src_1.placePiece)(a, (0, src_1.startOrder)(), a.pieces.indexOf('dois'));
    strict_1.default.equal(s.placed.length, 0);
    strict_1.default.notEqual(s.wrong, null);
    for (const x of a.answer)
        s = (0, src_1.placePiece)(a, s, a.pieces.indexOf(x));
    strict_1.default.ok((0, src_1.orderFinished)(a, s));
});
(0, node_test_1.test)('palavras e quadro de tarefas', () => {
    const w = (0, src_1.activityOf)({ id: 'tapw', rounds: [{ w: ['Então,', 'vence', 'né?'], hit: [0, 2], fb: 'ok' }] });
    strict_1.default.ok((0, src_1.wordsRight)(w.rounds[0], [2, 0]) && !(0, src_1.wordsRight)(w.rounds[0], [0, 1, 2]));
    const k = (0, src_1.activityOf)({ type: 'KANBAN', wip: 1, cards: [['A', 'hoje', 'A pronta'], ['B', 'sexta', 'B pronta']] });
    let s = (0, src_1.moveCard)(k, (0, src_1.moveCard)(k, (0, src_1.startKanban)(k), 0), 1);
    strict_1.default.match(s.note, /Só 1 em andamento/);
    s = (0, src_1.moveCard)(k, (0, src_1.moveCard)(k, (0, src_1.moveCard)(k, s, 0), 1), 1);
    strict_1.default.ok((0, src_1.kanbanFinished)(s));
});
(0, node_test_1.test)('confere rapidinho de cada tipo; formato sem tela devolve null', () => {
    const one = (0, src_1.checkActivityOf)({ type: 'SINGLE_CHOICE', prompt: 'P?', options: [{ text: 'a', isCorrect: true, feedback: 'f' }, { text: 'b', isCorrect: false }] });
    strict_1.default.equal(one.activity.steps[0].options.filter((o) => o.ok).length, 1);
    strict_1.default.equal((0, src_1.checkActivityOf)({ type: 'BUILD_SENTENCE', prompt: 'P', pieces: ['She', 'is', 'are'], answer: ['She', 'is'] }).activity.kind, 'order');
    const pairs = (0, src_1.checkActivityOf)({ type: 'MATCH_PAIRS', pairs: [{ left: 'a', right: '1' }, { left: 'b', right: '2' }] }).activity;
    strict_1.default.equal(pairs.steps.length, 2);
    strict_1.default.equal((0, src_1.activityOf)({ type: 'KTAP' }), null);
    strict_1.default.equal((0, src_1.activityOf)({ type: 'constructor' }), null);
});
(0, node_test_1.test)('a importação conhece os mesmos widgets que a tela desenha', () => {
    const line = (0, node_fs_1.readFileSync)('../content-ingest/src/schema.ts', 'utf8').match(/KNOWN_WIDGETS = \[([^\]]+)\]/)[1];
    const known = line.split(',').map((x) => x.trim().replace(/'/g, ''));
    strict_1.default.deepEqual(known.sort(), src_1.ACTIVITY_TYPES.filter((t) => t !== 'EXCEL' && t !== 'DIALOG').sort());
});
(0, node_test_1.test)('Inglês: frases e pronomes tocam a voz em inglês, sem ler a barra', () => {
    const a = (0, src_1.activityOf)({ type: 'PHRASE', list: [['It is a car.', 'É um carro.'], ["Yes, she did. / No, she didn't.", 'Sim. / Não.'], ['', 'vazia']] });
    strict_1.default.ok(a?.kind === 'listen');
    strict_1.default.equal(a.layout, 'list');
    strict_1.default.equal(a.items.length, 2);
    strict_1.default.equal(a.items[1].text, "Yes, she did. / No, she didn't.");
    strict_1.default.deepEqual((0, src_1.listenSound)(a.items[1]), { kind: 'TTS', lang: 'en-US', text: "Yes, she did. No, she didn't." });
    const p = (0, src_1.activityOf)({ type: 'PRON' });
    strict_1.default.ok(p?.kind === 'listen' && p.layout === 'grid');
    strict_1.default.deepEqual(p.items.map((i) => i.text), ['I', 'you', 'he', 'she', 'it', 'we', 'they']);
    strict_1.default.equal((0, src_1.activityOf)({ type: 'PHRASE', list: [] }), null);
});
