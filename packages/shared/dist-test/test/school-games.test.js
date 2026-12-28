"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const src_1 = require("../src");
function open(raw, kind) {
    const a = (0, src_1.activityOf)(raw);
    strict_1.default.equal(a?.kind, kind);
    strict_1.default.ok((0, src_1.openingSpeech)(a), 'tem o que narrar');
    return a;
}
(0, node_test_1.default)('robô: roda os comandos, bate na árvore, exige a maçã e só então chega', () => {
    const a = open({ type: 'KROBO', rounds: [{ n: 3, start: [0, 0], goal: [2, 0], w: [[1, 0]], get: [[1, 1]], say: 'Leve o robô.', fb: 'Isso! Chegou.' }, { n: 3, start: [0, 0], goal: [1, 0], say: 'Outra.' }] }, 'maze');
    const program = (cmds) => [...cmds].reduce((s, c) => (0, src_1.addCommand)(a, s, c), (0, src_1.startMaze)(a));
    strict_1.default.match((0, src_1.runMaze)(a, program('RR')).state.note.text, /comando 1.*na árvore/);
    strict_1.default.match((0, src_1.runMaze)(a, program('U')).state.note.text, /sair do tabuleiro/);
    strict_1.default.match((0, src_1.runMaze)(a, program('D')).state.note.text, /parou fora/);
    const ok = (0, src_1.runMaze)(a, program('DRRU'));
    strict_1.default.equal(ok.path.length, 5);
    strict_1.default.ok(ok.state.hit && !ok.state.done);
    strict_1.default.equal((0, src_1.nextMaze)(a, ok.state).r, 1);
    // a maçã some da casa depois de pega
    strict_1.default.equal((0, src_1.mazeCells)(a.rounds[0], [0, 0])[4].token?.text, 'maçã');
    strict_1.default.equal((0, src_1.mazeCells)(a.rounds[0], [2, 0], ok.path)[4].token, null);
});
(0, node_test_1.default)('robô: sem passar pela maçã não vale', () => {
    const a = open({ type: 'KROBO', rounds: [{ n: 3, start: [0, 0], goal: [1, 0], get: [[2, 2]], say: 'Leve.' }] }, 'maze');
    strict_1.default.match((0, src_1.runMaze)(a, (0, src_1.addCommand)(a, (0, src_1.startMaze)(a), 'R')).state.note.text, /faltou pegar a maçã/);
});
(0, node_test_1.default)('caminho: cada seta anda uma casa e a árvore barra', () => {
    const a = open({ type: 'KPATH', rounds: [{ a: [0, 3], b: [1, 2], w: [[1, 3]], say: 'Leve.', fb: 'Chegou!' }] }, 'maze');
    let s = (0, src_1.walkMaze)(a, (0, src_1.startMaze)(a), 'R');
    strict_1.default.deepEqual([s.pos, s.note?.ok], [[0, 3], false]);
    s = (0, src_1.walkMaze)(a, (0, src_1.walkMaze)(a, s, 'U'), 'R');
    strict_1.default.ok(s.done && s.note?.ok);
});
(0, node_test_1.default)('tocar na cena: diz onde tocou e segue quando acerta', () => {
    const a = open({ type: 'KHOT', sc: 'corpo', rounds: [{ id: 'mao', t: 'Onde está a mão?', say: 'Toque em uma mão.', fb: 'Isso! Essa é a mão.' }] }, 'spot');
    const at = (id) => a.spots.findIndex((p) => p.id === id);
    const s = (0, src_1.tapSpot)(a, (0, src_1.startSpot)(), at('cabeca'));
    strict_1.default.equal(s.note.text, 'Você tocou na cabeça. Tente de novo.');
    strict_1.default.ok((0, src_1.tapSpot)(a, s, at('mao')).done);
    strict_1.default.equal((0, src_1.activityOf)({ type: 'KHOT', sc: 'corpo', rounds: [{ id: 'asa', t: 'Asa?' }] }), null);
    strict_1.default.equal(open({ type: 'KSCENE', finds: ['bola', 'gato'] }, 'spot').rounds[0].word, 'BOLA');
});
(0, node_test_1.default)('memória: par errado fica à mostra até o próximo toque; todos os pares terminam', () => {
    const a = open({ type: 'KMEM', pairs: [['A', 'abelha'], ['U', 'uva']] }, 'memory');
    const [x, y] = [0, 1].map((p) => a.cards.flatMap((c, i) => (c.p === p ? [i] : [])));
    let s = (0, src_1.turnCard)(a, (0, src_1.turnCard)(a, (0, src_1.startMemory)(), x[0]), y[0]);
    strict_1.default.deepEqual([s.open.length, s.note?.ok], [2, false]);
    s = (0, src_1.turnCard)(a, s, x[0]);
    strict_1.default.deepEqual(s.open, [x[0]]);
    s = (0, src_1.turnCard)(a, s, x[1]);
    strict_1.default.deepEqual(s.found, [0]);
    strict_1.default.ok((0, src_1.turnCard)(a, (0, src_1.turnCard)(a, s, y[0]), y[1]).done);
});
(0, node_test_1.default)('contar: o número só vale depois de tocar em todas', () => {
    const a = open({ type: 'KCOUNT', rounds: [{ k: 'bola', n: 2 }] }, 'count');
    strict_1.default.equal(new Set(a.rounds[0].options).size, 3);
    let s = (0, src_1.pickCount)(a, (0, src_1.startCount)(), 2);
    strict_1.default.ok(!s.done);
    s = (0, src_1.tapThing)((0, src_1.tapThing)((0, src_1.tapThing)(s, 1), 1), 0);
    strict_1.default.ok((0, src_1.pickCount)(a, s, 3).note?.ok === false && (0, src_1.pickCount)(a, s, 2).done);
});
(0, node_test_1.default)('arrumar: coisa primeiro, depois a pasta certa', () => {
    const a = open({ type: 'KDESK', say: 'Arrume.', folders: [['pasta', 'FOTOS'], ['pasta', 'MÚSICAS']], files: [['foto', 0, 'praia'], ['tambor', 1, 'batuque']], end: 'Pronto!' }, 'desk');
    strict_1.default.equal((0, src_1.dropIn)(a, (0, src_1.startDesk)(), 0).note.ok, false);
    let s = (0, src_1.dropIn)(a, (0, src_1.pickFile)((0, src_1.startDesk)(), 0), 1);
    strict_1.default.deepEqual([s.sel, s.wrong, s.placed], [0, 1, []]);
    s = (0, src_1.dropIn)(a, s, 0);
    strict_1.default.ok((0, src_1.dropIn)(a, (0, src_1.pickFile)(s, 1), 1).done);
});
(0, node_test_1.default)('meu dia: limita a tela e pede uma brincadeira', () => {
    const a = open({ type: 'KTELA', say: 'Monte.', slots: ['M', 'T'], chips: ['tv', 'tablet', 'bola', 'livro'], max: 1, move: true }, 'day');
    const day = (x, y) => (0, src_1.checkDay)(a, (0, src_1.addToDay)((0, src_1.addToDay)((0, src_1.startDay)(a), x), y));
    strict_1.default.deepEqual(day(0, 1).over, [0, 1]);
    strict_1.default.match(day(0, 3).note.text, /mexer o corpo/);
    strict_1.default.ok(day(0, 2).done);
    strict_1.default.equal((0, src_1.clearSlot)(day(0, 1), 1).day[1], null);
});
(0, node_test_1.default)('senha: precisa dos quatro, e nada pessoal nem fácil', () => {
    const a = open({ type: 'KSENHA', rounds: [{ say: 'Faça.', chips: [['ANA', 'p', 'Ana'], ['123', 'e'], ['Gato'], ['azul'], ['7'], ['!']] }] }, 'password');
    const pick = (...k) => k.reduce((s, x) => (0, src_1.addPiece)(s, x), (0, src_1.startPassword)());
    strict_1.default.deepEqual([pick(), pick(2), pick(2, 3), pick(2, 3, 4), pick(2, 3, 4, 5), pick(2, 3, 4, 5, 0)].map((s) => (0, src_1.passwordStrength)(a, s).level), [0, 1, 2, 3, 4, 1]);
    strict_1.default.match((0, src_1.checkPassword)(a, pick(2, 3, 4, 5, 1)).note.text, /fáceis de adivinhar/);
    strict_1.default.ok((0, src_1.checkPassword)(a, pick(2, 3, 4, 5)).done);
});
(0, node_test_1.default)('imagem em código: aponta a linha e os quadrados diferentes', () => {
    const a = open({ type: 'KPIX', rounds: [{ code: ['01', '10'], name: 'Um risco', say: 'Siga.' }] }, 'pixel');
    const s = (0, src_1.checkPixels)(a, (0, src_1.paint)((0, src_1.startPixel)(), 1));
    strict_1.default.deepEqual([s.row, [0, 1, 2, 3].filter((k) => (0, src_1.wrongPixel)(a.rounds[0], s, k))], [1, [2]]);
    strict_1.default.ok((0, src_1.checkPixels)(a, (0, src_1.paint)(s, 2)).done);
});
(0, node_test_1.default)('circuito: só acende completo e fechado; o outro pede os dois testes', () => {
    const a = open({ type: 'CIRC' }, 'circuit');
    let s = ['pilha', 'lamp', 'chave'].reduce(src_1.addPart, (0, src_1.startCircuit)());
    strict_1.default.ok(!(0, src_1.flipSwitch)(s).done);
    s = (0, src_1.flipSwitch)((0, src_1.addPart)(s, 'fio'));
    strict_1.default.ok(s.done);
    const b = (0, src_1.circuitBoard)(a, s);
    strict_1.default.ok(b.t === 'svg' && b.svg.includes('id="k_glow"'));
    const two = (0, src_1.burnLamp)((0, src_1.startCircuit)());
    strict_1.default.ok(!two.done && (0, src_1.setParallel)(two, true).done);
});
(0, node_test_1.default)('conta de luz: chuveiro de 5.500 W por 40 min ao dia', () => {
    const a = open({ type: 'SIM', sim: 'e_kwh', moves: 2 }, 'sim');
    const s = (0, src_1.startSim)(a);
    strict_1.default.equal((0, src_1.simResult)(a, s).big, 'R$ 99,00');
    strict_1.default.match((0, src_1.simResult)(a, s).text, /5,5 kW × 20 h no mês = 110 kWh/);
    strict_1.default.equal((0, src_1.moveSim)(a, s, 0, 1), s); // já está no máximo
    strict_1.default.ok((0, src_1.moveSim)(a, (0, src_1.moveSim)(a, s, 1, -1), 1, 1).done);
    // os demais simuladores vêm prontos da API
    strict_1.default.deepEqual((0, src_1.activityOf)({ type: 'SIM', sim: 'outro' }), { kind: 'live-sim', sim: 'outro', moves: 3 });
});
(0, node_test_1.default)('sílabas: intruso fica de fora e o ditado não entrega a palavra', () => {
    const a = open({ type: 'KSYL', rounds: [{ k: 'lua', x: ['BO'], dit: 1 }] }, 'line');
    const r = a.rounds[0];
    strict_1.default.ok(r.dictation === 'lua' && !r.text.includes('lua') && r.pieces.length === 3);
    const at = (t) => r.pieces.findIndex((p) => p.text === t);
    strict_1.default.ok((0, src_1.lineRoundDone)(a, (0, src_1.tapLine)(a, (0, src_1.tapLine)(a, (0, src_1.tapLine)(a, (0, src_1.startLine)(), at('BO')), at('LU')), at('A'))));
    strict_1.default.equal(r.fb, 'LU + A = LUA');
});
(0, node_test_1.default)('os que viram escolha: uma certa por passo, com o quadro completo no fim', () => {
    const step = (raw) => open(raw, 'choices').steps;
    const [pick] = step({ type: 'KPICK', rounds: [{ L: 'A', o: ['gato', 'abelha'], ok: 'abelha' }] });
    strict_1.default.deepEqual([pick.options[0].why, (0, src_1.choiceSpeech)(pick.options[1])], ['Esse é o gato.', 'Isso! abelha começa com á.']);
    const [seq] = step({ type: 'KSEQ', rounds: [{ s: [2, 4], o: [5, 6], ok: 6 }] });
    strict_1.default.ok(seq.options[1].ok && JSON.stringify(seq.solved).includes('"6"'));
    const [cmp] = step({ type: 'KCMP', rounds: [{ k: 'bola', a: 5, b: 2, ask: 'menos' }] });
    strict_1.default.deepEqual(cmp.options.map((o) => o.ok), [false, true]);
    const [add] = step({ type: 'KADD', rounds: [{ k: 'ovo', a: 4, b: 1, op: '-' }] });
    strict_1.default.equal(add.options.find((o) => o.ok).text, '3');
    const det = step({ type: 'KDET', rounds: [{ s: ['A', 'LÂNPADA'], bad: 1, o: ['LÂMPADA', 'LÂNPADA'], ok: 'LÂMPADA', fb: 'Isso! Com M.' }] });
    strict_1.default.equal(det.length, 2);
    strict_1.default.deepEqual(det[1].solved, { t: 'text', text: 'A LÂMPADA', look: 'card' });
    const [cel] = step({ type: 'KCEL', rounds: [{ from: 'Super Jogos', av: 'app_jogo', msg: 'Baixe <u>x.biz</u>', o: ['SIM', 'NÃO'], ok: 1, fb: 'Isso! Golpe.', no: 'Cuidado.' }] });
    strict_1.default.deepEqual([cel.message.lines, cel.options.map((o) => o.why)], [['Baixe x.biz'], ['Cuidado.', 'Golpe.']]);
    const clues = (0, src_1.activityOf)({ type: 'DET', pistas: [['O mês', 'Julho']], q: 'Por quê?', opts: [['Certo', 'a'], ['Errado', 'b']] });
    strict_1.default.ok(clues?.kind === 'clues' && clues.question.steps[0].options.find((o) => o.ok).text === 'Certo');
});
