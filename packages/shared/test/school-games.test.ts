import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activityOf, addCommand, addPart, addPiece, addToDay, burnLamp, checkDay, checkPassword, checkPixels, choiceSpeech, circuitBoard, clearSlot, dropIn, flipSwitch, lineRoundDone, mazeCells, moveSim, nextMaze, openingSpeech, paint, passwordStrength, pickCount, pickFile,
  runMaze, setParallel, simResult, startCircuit, startCount, startDay, startDesk, startLine, startMaze, startMemory, startPassword, startPixel, startSim, startSpot, tapLine, tapSpot, tapThing, turnCard, walkMaze, wrongPixel,
  type Activity,
} from '../src';

function open<K extends Activity['kind']>(raw: unknown, kind: K): Extract<Activity, { kind: K }> {
  const a = activityOf(raw);
  assert.equal(a?.kind, kind);
  assert.ok(openingSpeech(a), 'tem o que narrar');
  return a as Extract<Activity, { kind: K }>;
}

test('robô: roda os comandos, bate na árvore, exige a maçã e só então chega', () => {
  const a = open({ type: 'KROBO', rounds: [{ n: 3, start: [0, 0], goal: [2, 0], w: [[1, 0]], get: [[1, 1]], say: 'Leve o robô.', fb: 'Isso! Chegou.' }, { n: 3, start: [0, 0], goal: [1, 0], say: 'Outra.' }] }, 'maze');
  const program = (cmds: string) => [...cmds].reduce((s, c) => addCommand(a, s, c as 'U'), startMaze(a));
  assert.match(runMaze(a, program('RR')).state.note!.text, /comando 1.*na árvore/);
  assert.match(runMaze(a, program('U')).state.note!.text, /sair do tabuleiro/);
  assert.match(runMaze(a, program('D')).state.note!.text, /parou fora/);
  const ok = runMaze(a, program('DRRU'));
  assert.equal(ok.path.length, 5);
  assert.ok(ok.state.hit && !ok.state.done);
  assert.equal(nextMaze(a, ok.state).r, 1);
  // a maçã some da casa depois de pega
  assert.equal(mazeCells(a.rounds[0], [0, 0])[4].token?.text, 'maçã');
  assert.equal(mazeCells(a.rounds[0], [2, 0], ok.path)[4].token, null);
});

test('robô: sem passar pela maçã não vale', () => {
  const a = open({ type: 'KROBO', rounds: [{ n: 3, start: [0, 0], goal: [1, 0], get: [[2, 2]], say: 'Leve.' }] }, 'maze');
  assert.match(runMaze(a, addCommand(a, startMaze(a), 'R')).state.note!.text, /faltou pegar a maçã/);
});

test('caminho: cada seta anda uma casa e a árvore barra', () => {
  const a = open({ type: 'KPATH', rounds: [{ a: [0, 3], b: [1, 2], w: [[1, 3]], say: 'Leve.', fb: 'Chegou!' }] }, 'maze');
  let s = walkMaze(a, startMaze(a), 'R');
  assert.deepEqual([s.pos, s.note?.ok], [[0, 3], false]);
  s = walkMaze(a, walkMaze(a, s, 'U'), 'R');
  assert.ok(s.done && s.note?.ok);
});

test('tocar na cena: diz onde tocou e segue quando acerta', () => {
  const a = open({ type: 'KHOT', sc: 'corpo', rounds: [{ id: 'mao', t: 'Onde está a mão?', say: 'Toque em uma mão.', fb: 'Isso! Essa é a mão.' }] }, 'spot');
  const at = (id: string) => a.spots.findIndex((p) => p.id === id);
  const s = tapSpot(a, startSpot(), at('cabeca'));
  assert.equal(s.note!.text, 'Você tocou na cabeça. Tente de novo.');
  assert.ok(tapSpot(a, s, at('mao')).done);
  assert.equal(activityOf({ type: 'KHOT', sc: 'corpo', rounds: [{ id: 'asa', t: 'Asa?' }] }), null);
  assert.equal(open({ type: 'KSCENE', finds: ['bola', 'gato'] }, 'spot').rounds[0].word, 'BOLA');
});

test('memória: par errado fica à mostra até o próximo toque; todos os pares terminam', () => {
  const a = open({ type: 'KMEM', pairs: [['A', 'abelha'], ['U', 'uva']] }, 'memory');
  const [x, y] = [0, 1].map((p) => a.cards.flatMap((c, i) => (c.p === p ? [i] : [])));
  let s = turnCard(a, turnCard(a, startMemory(), x[0]), y[0]);
  assert.deepEqual([s.open.length, s.note?.ok], [2, false]);
  s = turnCard(a, s, x[0]);
  assert.deepEqual(s.open, [x[0]]);
  s = turnCard(a, s, x[1]);
  assert.deepEqual(s.found, [0]);
  assert.ok(turnCard(a, turnCard(a, s, y[0]), y[1]).done);
});

test('contar: o número só vale depois de tocar em todas', () => {
  const a = open({ type: 'KCOUNT', rounds: [{ k: 'bola', n: 2 }] }, 'count');
  assert.equal(new Set(a.rounds[0].options).size, 3);
  let s = pickCount(a, startCount(), 2);
  assert.ok(!s.done);
  s = tapThing(tapThing(tapThing(s, 1), 1), 0);
  assert.ok(pickCount(a, s, 3).note?.ok === false && pickCount(a, s, 2).done);
});

test('arrumar: coisa primeiro, depois a pasta certa', () => {
  const a = open({ type: 'KDESK', say: 'Arrume.', folders: [['pasta', 'FOTOS'], ['pasta', 'MÚSICAS']], files: [['foto', 0, 'praia'], ['tambor', 1, 'batuque']], end: 'Pronto!' }, 'desk');
  assert.equal(dropIn(a, startDesk(), 0).note!.ok, false);
  let s = dropIn(a, pickFile(startDesk(), 0), 1);
  assert.deepEqual([s.sel, s.wrong, s.placed], [0, 1, []]);
  s = dropIn(a, s, 0);
  assert.ok(dropIn(a, pickFile(s, 1), 1).done);
});

test('meu dia: limita a tela e pede uma brincadeira', () => {
  const a = open({ type: 'KTELA', say: 'Monte.', slots: ['M', 'T'], chips: ['tv', 'tablet', 'bola', 'livro'], max: 1, move: true }, 'day');
  const day = (x: number, y: number) => checkDay(a, addToDay(addToDay(startDay(a), x), y));
  assert.deepEqual(day(0, 1).over, [0, 1]);
  assert.match(day(0, 3).note!.text, /mexer o corpo/);
  assert.ok(day(0, 2).done);
  assert.equal(clearSlot(day(0, 1), 1).day[1], null);
});

test('senha: precisa dos quatro, e nada pessoal nem fácil', () => {
  const a = open({ type: 'KSENHA', rounds: [{ say: 'Faça.', chips: [['ANA', 'p', 'Ana'], ['123', 'e'], ['Gato'], ['azul'], ['7'], ['!']] }] }, 'password');
  const pick = (...k: number[]) => k.reduce((s, x) => addPiece(s, x), startPassword());
  assert.deepEqual([pick(), pick(2), pick(2, 3), pick(2, 3, 4), pick(2, 3, 4, 5), pick(2, 3, 4, 5, 0)].map((s) => passwordStrength(a, s).level), [0, 1, 2, 3, 4, 1]);
  assert.match(checkPassword(a, pick(2, 3, 4, 5, 1)).note!.text, /fáceis de adivinhar/);
  assert.ok(checkPassword(a, pick(2, 3, 4, 5)).done);
});

test('imagem em código: aponta a linha e os quadrados diferentes', () => {
  const a = open({ type: 'KPIX', rounds: [{ code: ['01', '10'], name: 'Um risco', say: 'Siga.' }] }, 'pixel');
  const s = checkPixels(a, paint(startPixel(), 1));
  assert.deepEqual([s.row, [0, 1, 2, 3].filter((k) => wrongPixel(a.rounds[0], s, k))], [1, [2]]);
  assert.ok(checkPixels(a, paint(s, 2)).done);
});

test('circuito: só acende completo e fechado; o outro pede os dois testes', () => {
  const a = open({ type: 'CIRC' }, 'circuit');
  let s = (['pilha', 'lamp', 'chave'] as const).reduce(addPart, startCircuit());
  assert.ok(!flipSwitch(s).done);
  s = flipSwitch(addPart(s, 'fio'));
  assert.ok(s.done);
  const b = circuitBoard(a, s);
  assert.ok(b.t === 'svg' && b.svg.includes('id="k_glow"'));
  const two = burnLamp(startCircuit());
  assert.ok(!two.done && setParallel(two, true).done);
});

test('conta de luz: chuveiro de 5.500 W por 40 min ao dia', () => {
  const a = open({ type: 'SIM', sim: 'e_kwh', moves: 2 }, 'sim');
  const s = startSim(a);
  assert.equal(simResult(a, s).big, 'R$ 99,00');
  assert.match(simResult(a, s).text, /5,5 kW × 20 h no mês = 110 kWh/);
  assert.equal(moveSim(a, s, 0, 1), s); // já está no máximo
  assert.ok(moveSim(a, moveSim(a, s, 1, -1), 1, 1).done);
  // os demais simuladores vêm prontos da API
  assert.deepEqual(activityOf({ type: 'SIM', sim: 'outro' }), { kind: 'live-sim', sim: 'outro', moves: 3 });
});

test('sílabas: intruso fica de fora e o ditado não entrega a palavra', () => {
  const a = open({ type: 'KSYL', rounds: [{ k: 'lua', x: ['BO'], dit: 1 }] }, 'line');
  const r = a.rounds[0];
  assert.ok(r.dictation === 'lua' && !r.text!.includes('lua') && r.pieces.length === 3);
  const at = (t: string) => r.pieces.findIndex((p) => p.text === t);
  assert.ok(lineRoundDone(a, tapLine(a, tapLine(a, tapLine(a, startLine(), at('BO')), at('LU')), at('A'))));
  assert.equal(r.fb, 'LU + A = LUA');
});

test('os que viram escolha: uma certa por passo, com o quadro completo no fim', () => {
  const step = (raw: unknown) => open(raw, 'choices').steps;
  const [pick] = step({ type: 'KPICK', rounds: [{ L: 'A', o: ['gato', 'abelha'], ok: 'abelha' }] });
  assert.deepEqual([pick.options[0].why, choiceSpeech(pick.options[1])], ['Esse é o gato.', 'Isso! abelha começa com á.']);
  const [seq] = step({ type: 'KSEQ', rounds: [{ s: [2, 4], o: [5, 6], ok: 6 }] });
  assert.ok(seq.options[1].ok && JSON.stringify(seq.solved).includes('"6"'));
  const [cmp] = step({ type: 'KCMP', rounds: [{ k: 'bola', a: 5, b: 2, ask: 'menos' }] });
  assert.deepEqual(cmp.options.map((o) => o.ok), [false, true]);
  const [add] = step({ type: 'KADD', rounds: [{ k: 'ovo', a: 4, b: 1, op: '-' }] });
  assert.equal(add.options.find((o) => o.ok)!.text, '3');
  const det = step({ type: 'KDET', rounds: [{ s: ['A', 'LÂNPADA'], bad: 1, o: ['LÂMPADA', 'LÂNPADA'], ok: 'LÂMPADA', fb: 'Isso! Com M.' }] });
  assert.equal(det.length, 2);
  assert.deepEqual(det[1].solved, { t: 'text', text: 'A LÂMPADA', look: 'card' });
  const [cel] = step({ type: 'KCEL', rounds: [{ from: 'Super Jogos', av: 'app_jogo', msg: 'Baixe <u>x.biz</u>', o: ['SIM', 'NÃO'], ok: 1, fb: 'Isso! Golpe.', no: 'Cuidado.' }] });
  assert.deepEqual([cel.message!.lines, cel.options.map((o) => o.why)], [['Baixe x.biz'], ['Cuidado.', 'Golpe.']]);
  const clues = activityOf({ type: 'DET', pistas: [['O mês', 'Julho']], q: 'Por quê?', opts: [['Certo', 'a'], ['Errado', 'b']] });
  assert.ok(clues?.kind === 'clues' && clues.question.steps[0].options.find((o) => o.ok)!.text === 'Certo');
});
