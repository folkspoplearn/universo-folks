import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ACTIVITY_TYPES, activityOf, parseVisual, simulatorActivityOf, answerDialog, builtText, checkActivityOf, choiceSettled, dialogEnd, kanbanFinished, listenSound, metersOf, moveCard, nextChoice, orderFinished, pickChoice, placePiece, startChoices, startDialog, startKanban, startOrder, wordsRight, type ChoicesActivity, type DialogActivity, type KanbanActivity, type OrderActivity, type WordsActivity } from '../src';

const right = (a: ChoicesActivity, i: number) => a.steps[i].options.findIndex((o) => o.ok);

test('classificar: a errada explica e deixa tentar de novo; só a certa avança', () => {
  const a = activityOf({ type: 'SORTG', groups: ['Fato', 'Impacto'], items: [['Veio sem revisão', 0, 'O que aconteceu.'], ['Atrasou o envio', 1, 'O que gerou.']] }) as ChoicesActivity;
  let s = pickChoice(a, startChoices(), 1);
  assert.equal(choiceSettled(a, s), false);
  assert.equal(nextChoice(a, s), s);
  s = nextChoice(a, pickChoice(a, s, 0));
  assert.equal(s.i, 1);
  s = nextChoice(a, pickChoice(a, s, 1));
  assert.equal(s.end, 'won');
});

test('frases por partes: monta o texto no fim da rodada, e a certa não fica sempre em primeiro', () => {
  const round = (n: number) => ({ ctx: `Situação ${n}`, slots: [['A', [`boa ${n}`, 'x', 'y'], ['sim', 'não', 'não']], ['B', [`fim ${n}`, 'x', 'y'], ['sim', 'não', 'não']]], fb: 'ok' });
  const a = activityOf({ type: 'SLOTS', sep: ' → ', outLab: 'PEDIDO', rounds: [1, 2, 3, 4].map(round) }) as ChoicesActivity;
  assert.ok(a.steps.some((_s, i) => right(a, i) !== 0));
  let s = nextChoice(a, pickChoice(a, startChoices(), right(a, 0)));
  assert.equal(builtText(a, s), null);
  s = pickChoice(a, s, right(a, 1));
  assert.deepEqual(builtText(a, s), { label: 'PEDIDO', text: 'boa 1 → fim 1' });
});

test('medidor: toda escolha conta e o final depende da meta', () => {
  const a = activityOf({ type: 'MEDIDOR', unit: 'Confiança', start: 40, goal: 60, step: 'DIA', ev: [['um', [['bom', 20, ''], ['ruim', -20, '']]]], lose: 'de novo' }) as ChoicesActivity;
  const end = (good: boolean) => nextChoice(a, pickChoice(a, startChoices(), a.steps[0].options.findIndex((o) => o.ok === good)));
  assert.equal(end(true).end, 'won');
  assert.equal(end(false).end, 'lost');
  assert.equal(metersOf(a, pickChoice(a, startChoices(), right(a, 0)))[0].value, 60);
});

test('indicadores da ligação: precisa dos três na meta', () => {
  const a = activityOf({ type: 'KPI', meta: { tma: 300, fcr: 80, nps: 8.5 }, calls: [{ c: 'x', o: [['boa', 210, true, 9, '', 'g'], ['lenta', 480, true, 9, '', 'b']] }] }) as ChoicesActivity;
  const lenta = pickChoice(a, startChoices(), a.steps[0].options.findIndex((o) => o.text === 'lenta'));
  assert.equal(metersOf(a, startChoices())[0].text, 'meta até 5min00');
  assert.deepEqual(metersOf(a, lenta).map((m) => m.ok), [false, true, true]);
  assert.equal(nextChoice(a, lenta).end, 'lost');
});

test('conversa: segue as falas até um final, e conversa quebrada não entra', () => {
  const n = { a: { say: 'Oi', opts: [['Olá', 'f', 'g', 'cuidado'], ['Quê?', 'r', 'b', 'frio']] }, f: { say: 'Obrigada', end: 'g' }, r: { say: 'Tchau', end: 'b' } };
  const a = activityOf({ id: 'dialog', dlg: { start: 'a', who: 'Ana', cast: 'ana', role: 'cliente', ctx: 'x', call: true, n } }) as DialogActivity;
  assert.equal(a.label, 'Ana · ao telefone');
  const s = answerDialog(a, startDialog(a), a.nodes.a.options.findIndex((o) => o.to === 'f'));
  assert.equal(dialogEnd(a, s), 'g');
  assert.equal(activityOf({ type: 'CHAT', dlg: { start: 'a', n: { a: { say: 'Oi', opts: [['Olá', 'sumiu', 'g', '']] } } } }), null);
});

test('simulador de planilha: o pedido do visual vira a fala do personagem', () => {
  const visual = { kind: 'HTML', html: '<div class="dlgctx"><b>Marcos · gerente</b>“Calcula o lucro.”</div>' };
  const simulator = { id: 'excel', requestedBy: 'marcos', data: [['a']], steps: [{ t: 'x', ok: { sel: 'A1' } }] };
  const r = simulatorActivityOf({ simulator, visual })!;
  assert.ok(r.hideVisual && r.activity.kind === 'sheet');
  assert.deepEqual(r.activity.kind === 'sheet' && r.activity.task.who, { cast: 'marcos', label: 'Marcos · gerente', ask: 'Calcula o lucro.' });
  assert.equal(simulatorActivityOf({ simulator })!.hideVisual, false);
  assert.equal(JSON.stringify(parseVisual(visual)).includes('gerente: “Calcula'), true);
});

test('ordem: nunca começa pronta e só aceita a próxima certa', () => {
  const a = activityOf({ type: 'ORDEM', list: ['um', 'dois', 'três'], fb: '' }) as OrderActivity;
  assert.notDeepEqual(a.pieces, a.answer);
  let s = placePiece(a, startOrder(), a.pieces.indexOf('dois'));
  assert.equal(s.placed.length, 0);
  assert.notEqual(s.wrong, null);
  for (const x of a.answer) s = placePiece(a, s, a.pieces.indexOf(x));
  assert.ok(orderFinished(a, s));
});

test('palavras e quadro de tarefas', () => {
  const w = activityOf({ id: 'tapw', rounds: [{ w: ['Então,', 'vence', 'né?'], hit: [0, 2], fb: 'ok' }] }) as WordsActivity;
  assert.ok(wordsRight(w.rounds[0], [2, 0]) && !wordsRight(w.rounds[0], [0, 1, 2]));
  const k = activityOf({ type: 'KANBAN', wip: 1, cards: [['A', 'hoje', 'A pronta'], ['B', 'sexta', 'B pronta']] }) as KanbanActivity;
  let s = moveCard(k, moveCard(k, startKanban(k), 0), 1);
  assert.match(s.note!, /Só 1 em andamento/);
  s = moveCard(k, moveCard(k, moveCard(k, s, 0), 1), 1);
  assert.ok(kanbanFinished(s));
});

test('confere rapidinho de cada tipo; formato sem tela devolve null', () => {
  const one = checkActivityOf({ type: 'SINGLE_CHOICE', prompt: 'P?', options: [{ text: 'a', isCorrect: true, feedback: 'f' }, { text: 'b', isCorrect: false }] })!;
  assert.equal((one.activity as ChoicesActivity).steps[0].options.filter((o) => o.ok).length, 1);
  assert.equal(checkActivityOf({ type: 'BUILD_SENTENCE', prompt: 'P', pieces: ['She', 'is', 'are'], answer: ['She', 'is'] })!.activity.kind, 'order');
  const pairs = checkActivityOf({ type: 'MATCH_PAIRS', pairs: [{ left: 'a', right: '1' }, { left: 'b', right: '2' }] })!.activity as ChoicesActivity;
  assert.equal(pairs.steps.length, 2);
  assert.equal(activityOf({ type: 'KTAP' }), null);
  assert.equal(activityOf({ type: 'constructor' }), null);
});

test('a importação conhece os mesmos widgets que a tela desenha', () => {
  const line = readFileSync('../content-ingest/src/schema.ts', 'utf8').match(/KNOWN_WIDGETS = \[([^\]]+)\]/)![1];
  const known = line.split(',').map((x) => x.trim().replace(/'/g, ''));
  assert.deepEqual(known.sort(), ACTIVITY_TYPES.filter((t) => t !== 'EXCEL' && t !== 'DIALOG').sort());
});

test('Inglês: frases e pronomes tocam a voz em inglês, sem ler a barra', () => {
  const a = activityOf({ type: 'PHRASE', list: [['It is a car.', 'É um carro.'], ["Yes, she did. / No, she didn't.", 'Sim. / Não.'], ['', 'vazia']] });
  assert.ok(a?.kind === 'listen');
  assert.equal(a.layout, 'list');
  assert.equal(a.items.length, 2);
  assert.equal(a.items[1].text, "Yes, she did. / No, she didn't.");
  assert.deepEqual(listenSound(a.items[1]), { kind: 'TTS', lang: 'en-US', text: "Yes, she did. No, she didn't." });
  const p = activityOf({ type: 'PRON' });
  assert.ok(p?.kind === 'listen' && p.layout === 'grid');
  assert.deepEqual(p.items.map((i) => i.text), ['I', 'you', 'he', 'she', 'it', 'we', 'they']);
  assert.equal(activityOf({ type: 'PHRASE', list: [] }), null);
});
