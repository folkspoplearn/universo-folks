"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.kanbanFinished = exports.startKanban = exports.wordsRight = exports.nextPairs = exports.pairsRoundDone = exports.startPairs = exports.lineHint = exports.nextLine = exports.lineRoundDone = exports.startLine = exports.orderFinished = exports.startOrder = exports.dialogEnd = exports.startDialog = exports.choiceSettled = exports.startChoices = exports.ACTIVITY_TYPES = exports.listenSound = exports.steadyShuffle = void 0;
exports.activityOf = activityOf;
exports.simulatorActivityOf = simulatorActivityOf;
exports.checkActivityOf = checkActivityOf;
exports.pickChoice = pickChoice;
exports.nextChoice = nextChoice;
exports.metersOf = metersOf;
exports.builtText = builtText;
exports.choiceSpeech = choiceSpeech;
exports.openingSpeech = openingSpeech;
exports.answerDialog = answerDialog;
exports.placePiece = placePiece;
exports.tapLine = tapLine;
exports.tapPair = tapPair;
exports.moveCard = moveCard;
const characters_1 = require("./characters");
const visual_1 = require("./visual");
const board_1 = require("./board");
const narration_1 = require("./narration");
const sheet_sim_1 = require("./sheet-sim");
const raw_1 = require("./raw");
Object.defineProperty(exports, "steadyShuffle", { enumerable: true, get: function () { return raw_1.steadyShuffle; } });
const lesson_media_1 = require("./lesson-media");
const school_games_1 = require("./school-games");
const school_scenes_1 = require("./school-scenes");
const mix = (o, seed) => (0, raw_1.steadyShuffle)(o, seed + o.map((x) => x.text).join('|'));
/** [textos], [motivos] e a posição da certa */
const optionsOf = (texts, whys, right = 0) => (0, raw_1.arr)(texts).map((t, k) => ({ text: (0, raw_1.str)(t), ok: k === right, why: (0, raw_1.opt)((0, raw_1.arr)(whys)[k]) }));
const choices = (a) => a.steps.length && a.steps.every((s) => s.options.length > 1 && s.options.every((o) => o.text)) ? { kind: 'choices', mode: 'right', ...a } : null;
const LISTEN_LANG = 'en-US';
/** Som do cartão: sempre a voz em inglês. */
const listenSound = (i) => ({ kind: 'TTS', lang: LISTEN_LANG, text: i.voice });
exports.listenSound = listenSound;
const listen = (layout, pairs, say, end) => {
    // "Yes, she did. / No, she didn't.": a barra separa na tela, mas a voz não pode ler "slash"
    const items = pairs.map(raw_1.arr).map((p) => ({ text: (0, raw_1.str)(p[0]), meaning: (0, raw_1.str)(p[1]), voice: (0, raw_1.str)(p[0]).replace(/\s*\/\s*/g, ' ') })).filter((i) => i.text && i.meaning);
    return items.length ? { kind: 'listen', layout, say, end, items } : null;
};
const PRONOUNS = [['I', 'eu'], ['you', 'você'], ['he', 'ele'], ['she', 'ela'], ['it', 'ele / ela (coisa ou animal)'], ['we', 'nós'], ['they', 'eles / elas']];
/** "Legal, ético, transparente e seguro": as quatro perguntas, na ordem. */
const ETHICS = ['É legal?', 'É ético?', 'É transparente?', 'É seguro para todos?'];
const BUILDERS = {
    SORTG(w) {
        const groups = (0, raw_1.arr)(w.groups).map(raw_1.str);
        return choices({ title: 'Onde entra cada um?', steps: (0, raw_1.arr)(w.items).map(raw_1.arr).map((it) => ({
                text: (0, raw_1.str)(it[0]), inline: true, options: groups.map((g, k) => ({ text: g, ok: k === it[1], why: (0, raw_1.opt)(it[2]) })),
            })) });
    },
    SLOTS(w) {
        const steps = [];
        for (const r of (0, raw_1.arr)(w.rounds).filter(raw_1.isRec)) {
            const from = steps.length;
            const slots = (0, raw_1.arr)(r.slots).map(raw_1.arr);
            slots.forEach((s, k) => steps.push({
                tag: (0, raw_1.str)(s[0]), text: (0, raw_1.opt)(r.ctx), quote: (0, raw_1.opt)(r.raw) ?? (0, raw_1.opt)(r.say), options: mix(optionsOf(s[1], s[2]), (0, raw_1.str)(r.ctx ?? r.raw)),
                ...(k === slots.length - 1 ? { result: { label: (0, raw_1.opt)(w.outLab), from, sep: (0, raw_1.str)(w.sep) || ' ' }, after: (0, raw_1.opt)(r.fb) } : {}),
            }));
        }
        return choices({ steps });
    },
    POSE: body,
    PALCO: body,
    LIGA(w) {
        const pairs = (0, raw_1.arr)(w.pairs).map((p) => ((0, raw_1.isRec)(p) ? [p.left, p.right, p.why] : (0, raw_1.arr)(p)));
        return matchSteps(pairs.map((p) => ({ left: (0, raw_1.str)(p[0]), right: (0, raw_1.str)(p[1]), why: (0, raw_1.opt)(p[2]) })));
    },
    LACUNA(w) {
        const steps = [];
        for (const r of (0, raw_1.arr)(w.rounds).filter(raw_1.isRec)) {
            const gaps = (0, raw_1.arr)(r.gaps).map(raw_1.str);
            gaps.forEach((g, k) => {
                // lacunas já preenchidas aparecem no texto; a da vez fica em destaque
                let n = 0;
                const text = (0, raw_1.str)(r.t).replace(/_{2,}/g, () => { const i = n++; return i < k ? gaps[i] : i === k ? '［ ? ］' : '____'; });
                steps.push({ text, options: mix((0, raw_1.arr)(r.bank).map((b) => ({ text: (0, raw_1.str)(b), ok: (0, raw_1.str)(b) === g })), text), ...(k === gaps.length - 1 ? { after: (0, raw_1.opt)(r.fb) } : {}) });
            });
        }
        return choices({ title: 'Complete a frase', steps });
    },
    CRM(w) {
        const lines = (0, raw_1.arr)(w.lines).map(raw_1.str);
        const conf = (0, raw_1.arr)(w.conf);
        const steps = (0, raw_1.arr)(w.fields).map(raw_1.arr).map((f) => ({ tag: (0, raw_1.str)(f[0]), heard: lines.slice(0, (0, raw_1.num)(f[4], lines.length)), text: 'O que você registra neste campo?', options: mix(optionsOf(f[1], f[3], (0, raw_1.num)(f[2])), (0, raw_1.str)(f[0])) }));
        if (conf.length)
            steps.push({ tag: 'Confirmar', heard: lines, text: 'Como você confirma antes de encerrar?', options: mix(optionsOf(conf[0], conf[2], (0, raw_1.num)(conf[1])), 'conf') });
        return choices({ title: `Atendimento de ${(0, raw_1.str)(w.cust)} · protocolo ${(0, raw_1.str)(w.prot)}`, steps, win: { text: (0, raw_1.opt)(w.fb) } });
    },
    ETICA4(w) {
        const steps = [];
        for (const r of (0, raw_1.arr)(w.rounds).filter(raw_1.isRec)) {
            const ans = (0, raw_1.arr)(r.ans);
            ans.forEach((yes, k) => steps.push({
                tag: ETHICS[k], text: (0, raw_1.str)(r.sit), inline: true,
                options: [true, false].map((v) => ({ text: v ? 'Sim' : 'Não', ok: v === yes, why: (0, raw_1.opt)((0, raw_1.arr)(v === yes ? r.why : r.no)[k]) })),
                ...(k === ans.length - 1 ? { after: (0, raw_1.opt)(r.fb) } : {}),
            }));
        }
        return choices({ title: 'As quatro perguntas', steps, win: { text: (0, raw_1.opt)(w.end) } });
    },
    MEDIDOR(w) {
        return choices({
            mode: 'meter', meter: { label: (0, raw_1.str)(w.unit), start: (0, raw_1.num)(w.start), goal: (0, raw_1.num)(w.goal), unit: '%' }, nextLabel: (0, raw_1.opt)(w.nx),
            steps: (0, raw_1.arr)(w.ev).map(raw_1.arr).map((e, k) => ({ tag: `${(0, raw_1.str)(w.step) || 'MOMENTO'} ${k + 1}`, text: (0, raw_1.str)(e[0]), options: mix((0, raw_1.arr)(e[1]).map(raw_1.arr).map((o) => ({ text: (0, raw_1.str)(o[0]), delta: (0, raw_1.num)(o[1]), ok: (0, raw_1.num)(o[1]) > 0, why: (0, raw_1.opt)(o[2]) })), (0, raw_1.str)(e[0])) })),
            win: { title: (0, raw_1.opt)(w.winSay) ?? (0, raw_1.opt)(w.winT), text: (0, raw_1.opt)(w.fb) }, lose: (0, raw_1.opt)(w.lose),
        });
    },
    BAT(w) {
        const acts = (0, raw_1.arr)(w.acts).map(raw_1.arr).map((o) => ({ text: (0, raw_1.str)(o[0]), delta: (0, raw_1.num)(o[1]), ok: (0, raw_1.num)(o[1]) > 0, why: (0, raw_1.opt)(o[2]) }));
        return choices({
            mode: 'meter', meter: { label: 'Sua bateria', start: (0, raw_1.num)(w.start), goal: (0, raw_1.num)(w.goal), unit: '%' },
            steps: (0, raw_1.arr)(w.ev).map(raw_1.arr).map((e, k) => ({ tag: `LIGAÇÃO ${k + 1}`, text: (0, raw_1.str)(e[0]), before: (0, raw_1.num)(e[1]), options: mix(acts, (0, raw_1.str)(e[0])) })),
            win: { title: 'Você chegou bem ao fim do turno', text: (0, raw_1.opt)(w.fb) }, lose: 'A bateria acabou antes do fim do turno. Tente de novo, recarregando entre as ligações.',
        });
    },
    KPI(w) {
        const m = (0, raw_1.isRec)(w.meta) ? w.meta : {};
        return choices({
            mode: 'meter', kpi: { tma: (0, raw_1.num)(m.tma, 300), fcr: (0, raw_1.num)(m.fcr, 80), nps: (0, raw_1.num)(m.nps, 8) },
            steps: (0, raw_1.arr)(w.calls).filter(raw_1.isRec).map((c, k) => ({ tag: `LIGAÇÃO ${k + 1}`, text: (0, raw_1.str)(c.c), options: mix((0, raw_1.arr)(c.o).map(raw_1.arr).map((o) => ({ text: (0, raw_1.str)(o[0]), ok: o[5] === 'g', why: (0, raw_1.opt)(o[4]), kpi: { seconds: (0, raw_1.num)(o[1]), solved: o[2] === true, score: (0, raw_1.num)(o[3]) } })), (0, raw_1.str)(c.c)) })),
            win: { title: 'Indicadores na meta', text: (0, raw_1.opt)(w.fb) }, lose: 'Algum indicador ficou fora da meta. Tente de novo, equilibrando tempo, solução e cuidado.',
        });
    },
    CHAT: dialog,
    DIALOG: dialog,
    ORDEM(w) {
        const list = (0, raw_1.arr)(w.list).map(raw_1.str).filter(Boolean);
        return order(list, list, false, (0, raw_1.opt)(w.fb));
    },
    TAPW(w) {
        const rounds = (0, raw_1.arr)(w.rounds).filter(raw_1.isRec).map((r) => ({ words: (0, raw_1.arr)(r.w).map(raw_1.str), hit: (0, raw_1.arr)(r.hit).map((h) => (0, raw_1.num)(h, -1)).filter((h) => h >= 0), fb: (0, raw_1.str)(r.fb), tip: (0, raw_1.opt)(r.tip) })).filter((r) => r.words.length && r.hit.length);
        return rounds.length ? { kind: 'words', pause: w.gap === true, nextLabel: (0, raw_1.str)(w.nx) || 'Próxima frase', rounds } : null;
    },
    FLIP(w) {
        const cards = (0, raw_1.arr)(w.list).map(raw_1.arr).map((c) => ({ front: (0, raw_1.str)(c[0]), back: (0, raw_1.str)(c[1]), note: (0, raw_1.opt)(c[2]) })).filter((c) => c.front && c.back);
        const lab = (0, raw_1.arr)(w.lab).map(raw_1.str);
        return cards.length ? { kind: 'flip', labels: lab.length >= 2 ? [lab[0], lab[1]] : null, cards } : null;
    },
    STEPS(w) {
        const list = (0, raw_1.arr)(w.list).map(raw_1.str).filter(Boolean);
        return list.length > 1 ? { kind: 'steps', list } : null;
    },
    RESP: (w) => ({ kind: 'breathe', cycles: Math.max(1, Math.min(10, (0, raw_1.num)(w.cycles, 3))), fb: (0, raw_1.opt)(w.fb) }),
    REFLECT(w) {
        const questions = (0, raw_1.arr)(w.qs).map(raw_1.arr).map((q) => ({ label: (0, raw_1.str)(q[0]), ask: (0, raw_1.str)(q[1]), example: (0, raw_1.str)(q[2]) })).filter((q) => q.ask || q.label);
        return questions.length ? { kind: 'reflect', title: (0, raw_1.str)(w.outT) || 'Sua reflexão', questions } : null;
    },
    KANBAN(w) {
        const cards = (0, raw_1.arr)(w.cards).map(raw_1.arr).map((c) => ({ text: (0, raw_1.str)(c[0]), due: (0, raw_1.str)(c[1]), done: (0, raw_1.str)(c[2]) })).filter((c) => c.text);
        return cards.length ? { kind: 'kanban', wip: Math.max(1, (0, raw_1.num)(w.wip, 2)), cards, fb: (0, raw_1.opt)(w.fb) } : null;
    },
    CENA: lesson_media_1.sceneActivityOf,
    XL: sheet,
    EXCEL: sheet,
    // ---- Escola
    KTAP(w) {
        return choices({ title: 'Toque na resposta', steps: (0, raw_1.arr)(w.rounds).filter(raw_1.isRec).map((r) => {
                const opts = (0, raw_1.arr)(r.o).map(board_1.tokenOf);
                const right = (0, raw_1.arr)(r.o).indexOf(r.ok);
                const title = (0, narration_1.withoutMarks)((0, raw_1.str)(r.t));
                const ask = (0, narration_1.withoutMarks)((0, raw_1.str)(r.say));
                const seen = (0, board_1.boardOf)((0, raw_1.opt)(r.vis));
                return {
                    say: (0, raw_1.str)(r.say) || (0, raw_1.str)(r.t),
                    // a pergunta que já está escrita no quadro não se repete
                    text: seen && (0, board_1.boardText)(seen).toLowerCase() === (ask || title).toLowerCase() ? undefined : ask || title,
                    // o título curto só aparece quando diz algo que a pergunta não diz
                    board: seen ?? (title && ask && !ask.toLowerCase().includes(title.toLowerCase().replace(/[.…?!]+$/, '')) ? { t: 'text', text: title, look: 'plain' } : undefined),
                    cards: opts.some((o) => o.svg) || opts.every((o) => o.text.length <= 16 && o.text.split(/\s/).every((x) => x.length <= 10)),
                    options: opts.map((t, k) => ({
                        text: (0, narration_1.withoutMarks)(t.text), ok: k === right, ...(t.svg ? { token: t } : {}),
                        ...(k === right ? { spoken: (0, raw_1.opt)(r.fb) } : {}),
                        why: k === right ? praise(r.fb) : t.svg ? thisIs(t) : undefined,
                    })),
                };
            }) });
    },
    KSORT(w) {
        const ask = (0, raw_1.str)(w.ask);
        const groups = (0, raw_1.arr)(w.b).map(raw_1.str);
        return choices({ title: ask, steps: (0, raw_1.arr)(w.items).map(raw_1.arr).map((it) => {
                const item = (0, board_1.tokenOf)(it[0]);
                const say = (0, raw_1.str)(it[3]);
                const hint = (0, narration_1.withoutMarks)(say);
                const plain = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
                return {
                    // a fala vira texto na tela só quando acrescenta algo ao item ("Cabe numa mão. Uma uva.")
                    say: say ? (say.includes('?') ? say : `${say} ${ask}`) : `${item.text}. ${ask}`,
                    item: { ...item, text: (0, narration_1.withoutMarks)(item.text) }, inline: true, text: hint && !plain(item.text).includes(plain(hint)) ? hint : undefined,
                    options: groups.map((g, k) => ({ text: g, ok: k === it[1], why: praise(it[2]), spoken: (0, raw_1.opt)(it[2]) })),
                };
            }) });
    },
    KLINE(w) {
        const rounds = (0, raw_1.arr)(w.rounds).filter(raw_1.isRec).map((r) => {
            const answer = (0, raw_1.arr)(r.seq).map(board_1.tokenOf);
            const board = (0, board_1.boardOf)((0, raw_1.opt)(r.vis));
            return { say: (0, raw_1.str)(r.say) || 'Toque na ordem certa.', ...(board ? { board } : {}), answer, pieces: scrambled([...answer, ...(0, raw_1.arr)(r.x).map(board_1.tokenOf)], answer, (t) => t.text), fb: praise(r.fb) ?? '', spoken: (0, raw_1.str)(r.fb) };
        }).filter((r) => r.answer.length > 1);
        return rounds.length ? { kind: 'line', rounds } : null;
    },
    KPAR(w) {
        const rounds = (0, raw_1.arr)(w.rounds).filter(raw_1.isRec).map((r) => {
            const pairs = (0, raw_1.arr)(r.pairs).map(raw_1.arr).filter((p) => p.length >= 2).map((p) => [(0, board_1.tokenOf)(p[0]), (0, board_1.tokenOf)(p[1])]);
            const rights = pairs.map((p) => p[1]);
            return {
                title: (0, raw_1.opt)(r.t), say: (0, raw_1.str)(r.say) || 'Forme os pares.', english: r.en === true, why: praise(r.why) ?? '', fb: praise(r.fb) ?? '', spoken: (0, raw_1.str)(r.fb),
                left: pairs.map((p) => p[0]), right: scrambled(rights, rights, (t) => t.text), match: rights.map((t) => t.text),
            };
        }).filter((r) => r.left.length > 1);
        return rounds.length ? { kind: 'pairs', rounds } : null;
    },
    KPICK(w) {
        return choices({ title: 'Qual começa com esta letra?', steps: (0, raw_1.recs)(w.rounds).map((r) => {
                const L = (0, raw_1.str)(r.L);
                const name = school_scenes_1.LETTER_NAMES[L] ?? L;
                return {
                    say: `Toque na figura que começa com a letra ${name}.`, text: 'Toque na figura que começa com esta letra.', board: { t: 'text', text: L, look: 'big' }, cards: true,
                    options: (0, raw_1.arr)(r.o).map((k) => { const t = (0, board_1.tokenOf)(k); const ok = k === r.ok; return { text: t.text, token: t, ok, why: ok ? `${upFirst(t.text)} começa com ${L}.` : thisIs(t), ...(ok ? { spoken: `${t.text} começa com ${name}.` } : {}) }; }),
                };
            }) });
    },
    KSEQ(w) {
        return choices({ title: 'Descubra o segredo da fila', steps: (0, raw_1.recs)(w.rounds).map((r) => {
                const row = (0, raw_1.arr)(r.s).map((x) => tokenBoard((0, board_1.tokenOf)(x), 52));
                const ask = (0, raw_1.str)(r.say) || 'O que vem depois? Complete a fila.';
                const right = (0, board_1.tokenOf)(r.ok);
                return {
                    say: ask, text: (0, narration_1.withoutMarks)(ask), cards: true,
                    board: { t: 'row', items: [...row, { t: 'text', text: '?', look: 'op' }] }, solved: { t: 'row', items: [...row, tokenBoard(right, 52, 'op')] },
                    options: (0, raw_1.arr)(r.o).map((x) => { const t = (0, board_1.tokenOf)(x); const ok = x === r.ok; return { text: t.text, ...(t.svg ? { token: t } : {}), ok, why: ok ? 'Você descobriu o segredo.' : 'Olhe a fila desde o começo.' }; }),
                };
            }) });
    },
    KCMP(w) {
        return choices({ title: 'Compare os grupos', steps: (0, raw_1.recs)(w.rounds).map((r) => {
                const more = r.ask === 'mais';
                const t = (0, board_1.tokenOf)(r.k);
                const n = [(0, raw_1.num)(r.a), (0, raw_1.num)(r.b)];
                return {
                    say: `Toque no grupo que tem ${(0, raw_1.str)(r.ask)}.`, text: `Qual grupo tem ${(0, raw_1.str)(r.ask)}?`, cards: true,
                    options: n.map((v, k) => {
                        const other = n[1 - k];
                        const ok = more ? v > other : v < other;
                        return { text: `grupo com ${v}: ${t.text}`, board: things(t, v, 0, 3, 34), ok, why: ok ? `${v} é ${(0, raw_1.str)(r.ask)} que ${other}.` : `Esse tem ${v}. O outro tem ${other}.` };
                    }),
                };
            }) });
    },
    KADD(w) {
        return choices({ title: 'Conte para descobrir', steps: (0, raw_1.recs)(w.rounds).map((r) => {
                const t = (0, board_1.tokenOf)(r.k);
                const [a, b] = [(0, raw_1.num)(r.a), (0, raw_1.num)(r.b)];
                const minus = r.op === '-';
                const res = minus ? a - b : a + b;
                const sum = `${a} ${minus ? '−' : '+'} ${b} =`;
                const pics = minus ? things(t, a, b) : { t: 'row', items: [things(t, a), { t: 'text', text: '+', look: 'op' }, things(t, b)] };
                const board = (end) => ({ t: 'col', items: [pics, { t: 'text', text: `${sum} ${end}`, look: 'plain' }] });
                return {
                    say: minus ? `Tinha ${a}. ${b === 1 ? 'Saiu 1' : `Saíram ${b}`}. Quantos ficaram?` : `${a} mais ${b}. Quantos são ao todo?`, text: minus ? `Tinha ${a}. ${b === 1 ? 'Saiu 1' : `Saíram ${b}`}. Quantos ficaram?` : 'Quantos são ao todo?', cards: true,
                    board: board('?'), solved: board(res),
                    options: (0, school_games_1.nearNumbers)(res, `${(0, raw_1.str)(r.k)}${sum}`).map((v) => ({ text: String(v), ok: v === res, why: v === res ? `${sum} ${res}.` : 'Conte de novo.', ...(v === res ? { spoken: `${a} ${minus ? 'menos' : 'mais'} ${b} é ${res}.` } : {}) })),
                };
            }) });
    },
    KDET(w) {
        return choices({ title: 'Detetive das letras', steps: (0, raw_1.recs)(w.rounds).flatMap((r) => {
                const words = (0, raw_1.arr)(r.s).map(raw_1.str);
                const at = (0, raw_1.num)(r.bad, -1);
                const phrase = (x) => ({ t: 'text', text: words.map((t, k) => (k === at ? x : t)).join(' '), look: 'card' });
                return [
                    { say: (0, raw_1.opt)(r.say) ?? `Leia a frase: ${words.join(' ').toLowerCase()}. Uma palavra está escrita errado. Ache e toque nela.`, text: 'Uma palavra está escrita errado. Toque nela.', inline: true, flow: true,
                        options: words.map((t, k) => ({ text: t, ok: k === at, why: k === at ? 'Você achou a palavra errada.' : `${t} está certo.` })) },
                    { say: 'Como se escreve certo?', text: 'Como se escreve certo?', board: phrase('［ ? ］'), solved: phrase((0, raw_1.str)(r.ok)), cards: true,
                        options: (0, raw_1.arr)(r.o).map((x) => ({ text: (0, raw_1.str)(x), ok: x === r.ok, why: x === r.ok ? praise(r.fb) : praise(r.no) ?? 'Não é esse. Leia em voz alta.', ...(x === r.ok ? { spoken: (0, raw_1.opt)(r.fb) } : {}) })) },
                ];
            }) });
    },
    KCEL(w) {
        return choices({ title: 'Chegou uma mensagem', steps: (0, raw_1.recs)(w.rounds).map((r) => {
                const lines = [...(0, raw_1.arr)(r.pre), r.msg].map((m) => (0, visual_1.htmlToText)((0, raw_1.str)(m)));
                const from = (0, raw_1.str)(r.from);
                return { ...answers(r), say: `Chegou uma mensagem de ${(0, raw_1.str)(r.fromSay) || from}. ${(0, raw_1.opt)(r.say) ?? lines.join(' ')}`, text: 'O que você faz?', message: { from, sub: (0, raw_1.str)(r.sub) || 'agora', avatar: (0, board_1.tokenOf)((0, raw_1.str)(r.av) || from.charAt(0)), lines } };
            }) });
    },
    KQUAD(w) {
        return choices({ title: 'Complete a história', steps: (0, raw_1.recs)(w.rounds).map((r) => {
                const comic = (fill) => ({ t: 'comic', panels: (0, raw_1.recs)(r.p).map((p, k) => ({
                        who: (0, raw_1.arr)(p.a).map(board_1.tokenOf), shape: p.t === 'pensa' ? 'think' : p.t === 'grito' ? 'shout' : 'talk', ...((0, raw_1.opt)(p.n) ? { caption: (0, raw_1.str)(p.n) } : {}), ...((0, raw_1.opt)(p.fx) ? { sound: (0, raw_1.str)(p.fx) } : {}),
                        ...(k === r.blank ? { balloon: fill ?? '?', blank: !fill } : (0, raw_1.opt)(p.b) ? { balloon: (0, raw_1.str)(p.b) } : {}),
                    })) });
                return { ...answers(r), say: (0, raw_1.str)(r.say), text: (0, narration_1.withoutMarks)((0, raw_1.str)(r.say)), board: comic(null), solved: comic((0, raw_1.str)((0, raw_1.arr)(r.o)[(0, raw_1.num)(r.ok)])) };
            }) });
    },
    KSYL(w) {
        const rounds = (0, raw_1.recs)(w.rounds).flatMap((r) => {
            const key = (0, raw_1.str)(r.k);
            const syl = Object.prototype.hasOwnProperty.call(school_scenes_1.SYLLABLES, key) ? school_scenes_1.SYLLABLES[key] : [];
            const t = (0, board_1.tokenOf)(key);
            if (syl.length < 2)
                return [];
            const answer = syl.map((x) => ({ text: x }));
            const pieces = [...answer, ...(0, raw_1.arr)(r.x).map((x) => ({ text: (0, raw_1.str)(x) }))];
            return [{
                    say: r.dit ? `Escute e monte a palavra: ${t.text}.` : `Monte a palavra ${t.text}.`, text: r.dit ? 'Escute e monte a palavra.' : 'Junte os pedacinhos e monte a palavra.',
                    ...(r.dit ? { dictation: t.text } : {}), board: tokenBoard(t, 130), answer, pieces: scrambled(pieces, answer, (x) => x.text),
                    fb: `${syl.join(' + ')} = ${syl.join('')}`, spoken: `${syl.join(', ').toLowerCase()}. ${t.text}!`,
                }];
        });
        return rounds.length ? { kind: 'line', rounds } : null;
    },
    KVOG(w) {
        const cards = [['A', 'abelha'], ['E', 'estrela'], ['I', 'ilha'], ['O', 'ovo'], ['U', 'uva']].map(([L, k]) => { const t = (0, board_1.tokenOf)(k); return { front: L, back: t.text.toUpperCase(), token: t, say: `${school_scenes_1.LETTER_NAMES[L]}. ${school_scenes_1.LETTER_NAMES[L]} de ${t.text}.` }; });
        return { kind: 'flip', labels: null, say: (0, raw_1.str)(w.say) || 'Toque em cada letra para ouvir.', cards };
    },
    // ---- Inglês para adultos
    PHRASE: (w) => listen('list', (0, raw_1.arr)(w.list), 'Toque nas frases e ouça.', 'Você ouviu todas. Toque de novo para repetir em voz alta.'),
    PRON: () => listen('grid', PRONOUNS, 'Toque e ouça cada um.', 'Agora você sabe quem é quem.'),
    // ---- 6º ano em diante
    MARK(w) {
        return choices({ title: 'Leia e toque na frase', nextLabel: 'Próximo texto', steps: (0, raw_1.recs)(w.rounds).map((r) => ({
                text: (0, raw_1.str)(r.ask), options: (0, raw_1.arr)(r.s).map((t, k) => ({ text: (0, raw_1.str)(t), ok: k === r.ok, why: k === r.ok ? (0, raw_1.opt)(r.why) : ((0, raw_1.opt)(r.dica) ?? 'Releia com calma.') })),
            })) });
    },
    PROP(w) {
        return choices({ title: 'Monte a sua proposta', steps: (0, raw_1.recs)(w.slots).map((x) => ({
                tag: (0, raw_1.str)(x.n), text: (0, raw_1.str)(x.q), options: mix((0, raw_1.arr)(x.o).map(raw_1.arr).map((o) => ({ text: (0, raw_1.str)(o[0]), ok: o[1] === true, why: (0, raw_1.opt)(o[2]) })), (0, raw_1.str)(x.n)), result: { label: 'Sua proposta', from: 0, sep: ' ' },
            })) });
    },
    DET(w) {
        const cards = (0, raw_1.arr)(w.pistas).map(raw_1.arr).map((p) => ({ front: (0, raw_1.str)(p[0]), back: (0, raw_1.str)(p[1]) })).filter((c) => c.front && c.back);
        const opts = (0, raw_1.arr)(w.opts).map(raw_1.arr);
        const question = choices({ title: 'Junte as pistas', steps: [{ text: (0, raw_1.str)(w.q), options: mix(optionsOf(opts.map((o) => o[0]), opts.map((o) => o[1])), (0, raw_1.str)(w.q)) }] });
        return cards.length && question ? { kind: 'clues', clues: { kind: 'flip', labels: null, cards }, question } : null;
    },
    ...school_games_1.GAME_BUILDERS,
    // a conta de luz tem tela própria; os demais simuladores vêm prontos da API (lesson-media)
    SIM: (w) => school_games_1.GAME_BUILDERS.SIM(w) ?? (0, lesson_media_1.liveSimOf)(w),
};
const upFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const thisIs = (t) => `${t.gender === 'a' ? 'Essa é a' : 'Esse é o'} ${t.text}.`;
const tokenBoard = (t, w, look = 'plain') => (t.svg ? { t: 'svg', svg: t.svg, w, ratio: 1, label: t.text } : { t: 'text', text: t.text, look });
/** Grupo de figuras iguais; as últimas `out` saem (apagadas). */
function things(t, n, out = 0, cols = 5, cell = 40) {
    return { t: 'grid', cols: Math.max(1, Math.min(n, cols)), cell, items: Array.from({ length: n }, (_, k) => ({ t: 'svg', svg: t.svg ?? '', w: cell, ratio: 1, ...(k >= n - out ? { faded: true } : {}) })) };
}
/** Respostas em texto com um comentário para a certa e outro para a errada. */
const answers = (r) => ({
    options: (0, raw_1.arr)(r.o).map((t, k) => ({ text: (0, raw_1.str)(t), ok: k === r.ok, why: praise(k === r.ok ? r.fb : r.no) ?? (k === r.ok ? undefined : 'Pense de novo.'), ...(k === r.ok ? { spoken: (0, raw_1.opt)(r.fb) } : {}) })),
});
/** A tela já diz "Isso!": o comentário entra sem repetir. */
function praise(v) {
    return (0, narration_1.withoutMarks)((0, raw_1.str)(v)).replace(/^isso!\s*/i, '') || undefined;
}
/** Embaralha sem nunca começar pronto. */
function scrambled(pieces, answer, key) {
    let mixed = (0, raw_1.steadyShuffle)(pieces, answer.map(key).join('|'));
    for (let n = 1; n < pieces.length && answer.every((a, k) => key(mixed[k]) === key(a)); n++)
        mixed = [...mixed.slice(1), mixed[0]];
    return mixed;
}
function body(w) {
    return choices({ title: 'Escolha a melhor postura', win: { title: (0, raw_1.opt)(w.ok), text: (0, raw_1.opt)(w.fb) }, steps: (0, raw_1.arr)(w.rows).map(raw_1.arr).map((r) => ({ tag: (0, raw_1.str)(r[0]), options: mix(optionsOf(r[1], [r[2], r[3]]), (0, raw_1.str)(r[0])) })) });
}
function sheet(w) {
    const task = (0, sheet_sim_1.sheetTaskOf)(w);
    return task ? { kind: 'sheet', task } : null;
}
function order(pieces, answer, sentence, fb, title) {
    if (answer.length < 2)
        return null;
    return { kind: 'order', sentence, pieces: scrambled(pieces, answer, (p) => p), answer, fb, title };
}
function matchSteps(pairs) {
    const rights = (0, raw_1.steadyShuffle)([...new Set(pairs.map((p) => p.right))], pairs.map((p) => p.left).join('|'));
    return choices({ title: 'Qual combina?', steps: pairs.map((p) => ({ text: p.left, options: rights.map((r) => ({ text: r, ok: r === p.right, ...(r === p.right ? { why: p.why } : {}) })) })) });
}
const ENDS = {
    g: { title: 'Boa conversa', text: 'Você ouviu, respondeu com cuidado e chegou a um bom final.' },
    m: { title: 'Quase lá', text: 'Resolveu, mas faltou cuidado em algum ponto. Tente outro caminho.' },
    b: { title: 'A conversa desandou', text: 'Volte e tente de novo, por outro caminho.' },
};
const tone = (v) => (v === 'g' || v === 'm' ? v : 'b');
function dialog(w) {
    const d = (0, raw_1.isRec)(w.dlg) ? w.dlg : null;
    const n = d && (0, raw_1.isRec)(d.n) ? d.n : null;
    if (!d || !n)
        return null;
    const nodes = {};
    for (const [id, x] of Object.entries(n)) {
        if (!(0, raw_1.isRec)(x))
            return null;
        const options = (0, raw_1.arr)(x.opts).map(raw_1.arr).map((o) => ({ text: (0, raw_1.str)(o[0]), to: (0, raw_1.str)(o[1]), tone: tone(o[2]), why: (0, raw_1.str)(o[3]) }));
        nodes[id] = { say: (0, raw_1.str)(x.say), options: (0, raw_1.steadyShuffle)(options, (0, raw_1.str)(x.say) + id), ...(x.end ? { end: tone(x.end) } : {}) };
    }
    const start = (0, raw_1.str)(d.start);
    // conversa quebrada (aponta para uma fala que não existe) não entra: a pessoa ficaria presa
    if (!nodes[start] || Object.values(nodes).some((x) => !x.end && (!x.options.length || x.options.some((o) => !nodes[o.to]))))
        return null;
    const ends = (0, raw_1.isRec)(d.end) ? d.end : {};
    const end = (t) => { const e = (0, raw_1.arr)(ends[t]); return e.length ? { title: (0, raw_1.str)(e[0]), text: (0, raw_1.str)(e[1]) } : ENDS[t]; };
    const cast = (0, raw_1.str)(d.cast);
    const name = (0, raw_1.str)(d.who) || characters_1.CHARACTERS[cast]?.name || 'Cliente';
    return {
        kind: 'dialog', cast, label: d.call === true ? `${name} · ao telefone` : [name, (0, raw_1.str)(d.role)].filter(Boolean).join(' · '), place: (0, raw_1.opt)(d.place),
        context: (0, raw_1.str)(d.ctx), start, nodes, ends: { g: end('g'), m: end('m'), b: end('b') },
    };
}
/** Atividade de um widget ou simulador; null = o app ainda não sabe desenhar esse formato. */
function activityOf(raw) {
    if (!(0, raw_1.isRec)(raw))
        return null;
    const type = ((0, raw_1.str)(raw.type) || (0, raw_1.str)(raw.id)).toUpperCase();
    return Object.prototype.hasOwnProperty.call(BUILDERS, type) ? BUILDERS[type](raw) : null;
}
/**
 * Simulador de uma questão da prática. Na planilha, o pedido do personagem vem no visual da questão
 * (<b>nome · cargo</b>“pedido”): vira a fala dele, e a tela não repete o visual.
 */
function simulatorActivityOf(q) {
    const activity = activityOf(q.simulator);
    if (!activity)
        return null;
    const cast = (0, raw_1.isRec)(q.simulator) ? (0, raw_1.str)(q.simulator.requestedBy) : '';
    const m = q.visual?.html?.match(/<b>([^<]+)<\/b>\s*“([^<”]+)”/);
    if (activity.kind !== 'sheet' || activity.task.who || !cast || !m)
        return { activity, hideVisual: false };
    return { activity: { kind: 'sheet', task: { ...activity.task, who: { cast, label: (0, visual_1.htmlToText)(m[1]), ask: (0, visual_1.htmlToText)(m[2]) } } }, hideVisual: true };
}
/** Formatos prontos na web e no app (packages/content-ingest usa a mesma lista nos avisos da importação). */
exports.ACTIVITY_TYPES = Object.keys(BUILDERS);
/** "Confere rapidinho": questão solta da tela ou do vídeo, corrigida na hora e sem nota. */
function checkActivityOf(raw) {
    if (!(0, raw_1.isRec)(raw))
        return null;
    const prompt = (0, raw_1.str)(raw.prompt);
    const make = () => {
        switch (raw.type) {
            case 'SINGLE_CHOICE':
            case 'TRUE_FALSE': {
                const options = (0, raw_1.arr)(raw.options).filter(raw_1.isRec).map((o) => ({ text: (0, raw_1.str)(o.text), ok: o.isCorrect === true, why: (0, raw_1.opt)(o.feedback) }));
                return options.some((o) => o.ok) ? choices({ steps: [{ options: raw.type === 'TRUE_FALSE' ? options : mix(options, prompt), inline: raw.type === 'TRUE_FALSE', after: (0, raw_1.opt)(raw.explanation) }] }) : null;
            }
            case 'CLASSIFY': return BUILDERS.SORTG({ groups: raw.groups, items: (0, raw_1.arr)(raw.items).filter(raw_1.isRec).map((i) => [i.text, i.group, i.feedback]) });
            case 'MATCH_PAIRS': return matchSteps((0, raw_1.arr)(raw.pairs).filter(raw_1.isRec).map((p) => ({ left: (0, raw_1.str)(p.left), right: (0, raw_1.str)(p.right) })));
            case 'ORDER':
            case 'BUILD_SENTENCE': return order((0, raw_1.arr)(raw.pieces).map(raw_1.str), (0, raw_1.arr)(raw.answer).map(raw_1.str), raw.type === 'BUILD_SENTENCE', (0, raw_1.opt)(raw.explanation));
            case 'SIMULATOR': return activityOf(raw.simulator);
            default: return null;
        }
    };
    const activity = make();
    return activity ? { prompt, activity } : null;
}
const startChoices = () => ({ i: 0, picked: null, tried: [], picks: [], end: null });
exports.startChoices = startChoices;
const clamp = (n) => Math.max(0, Math.min(100, n));
function pickChoice(a, s, k) {
    if (s.end || s.tried.includes(k))
        return s;
    if (s.picked !== null && (a.mode === 'meter' || a.steps[s.i].options[s.picked].ok))
        return s; // já decidido
    return { ...s, picked: k, tried: a.mode === 'right' && !a.steps[s.i].options[k].ok ? [...s.tried, k] : s.tried };
}
/** O passo atual está resolvido e dá para seguir? */
const choiceSettled = (a, s) => s.picked !== null && (a.mode === 'meter' || a.steps[s.i].options[s.picked].ok);
exports.choiceSettled = choiceSettled;
function nextChoice(a, s) {
    if (!(0, exports.choiceSettled)(a, s))
        return s;
    const picks = [...s.picks, s.picked];
    if (s.i < a.steps.length - 1)
        return { i: s.i + 1, picked: null, tried: [], picks, end: null };
    const end = a.mode === 'right' || metersOf(a, { ...s, picks, picked: null, i: a.steps.length }).every((m) => m.ok) ? 'won' : 'lost';
    return { ...s, picks, end };
}
/** Medidores com as escolhas feitas até agora (contando a que acabou de ser marcada). */
function metersOf(a, s) {
    const picks = s.picked !== null && s.picks.length === s.i ? [...s.picks, s.picked] : s.picks;
    const chosen = picks.map((k, i) => a.steps[i].options[k]);
    if (a.meter) {
        let v = a.meter.start;
        a.steps.forEach((st, i) => {
            if (i <= s.i)
                v = clamp(v + (st.before ?? 0));
            if (chosen[i])
                v = clamp(v + (chosen[i].delta ?? 0));
        });
        return [{ ...a.meter, value: v, ok: v >= a.meter.goal, pct: v, text: `${v}${a.meter.unit}` }];
    }
    if (!a.kpi)
        return [];
    const k = chosen.flatMap((o) => (o.kpi ? [o.kpi] : []));
    const n = k.length;
    const avg = (f) => (n ? k.reduce((t, x) => t + f(x), 0) / n : 0);
    const [tma, fcr, nps] = [avg((x) => x.seconds), avg((x) => (x.solved ? 100 : 0)), avg((x) => x.score)];
    const time = (sec) => `${Math.floor(Math.round(sec) / 60)}min${String(Math.round(sec) % 60).padStart(2, '0')}`;
    const one = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');
    return [
        { label: 'Tempo médio (TMA)', value: tma, goal: a.kpi.tma, start: 0, unit: 's', ok: n > 0 && tma <= a.kpi.tma, pct: clamp((tma / (a.kpi.tma * 1.5)) * 100), text: n ? `${time(tma)} · meta até ${time(a.kpi.tma)}` : `meta até ${time(a.kpi.tma)}` },
        { label: 'Resolvido de primeira (FCR)', value: fcr, goal: a.kpi.fcr, start: 0, unit: '%', ok: n > 0 && fcr >= a.kpi.fcr, pct: fcr, text: n ? `${Math.round(fcr)}% · meta ${a.kpi.fcr}%` : `meta ${a.kpi.fcr}%` },
        { label: 'Nota do cliente', value: nps, goal: a.kpi.nps, start: 0, unit: '', ok: n > 0 && nps >= a.kpi.nps, pct: nps * 10, text: n ? `${one(nps)} · meta ${one(a.kpi.nps)}` : `meta ${one(a.kpi.nps)}` },
    ];
}
/** Frase montada na rodada (ex.: pedido claro), quando o passo fecha uma rodada. */
function builtText(a, s) {
    const r = a.steps[s.i]?.result;
    if (!r || !(0, exports.choiceSettled)(a, s))
        return null;
    const picks = s.picks.length === s.i ? [...s.picks, s.picked] : s.picks;
    return { label: r.label, text: picks.slice(r.from, s.i + 1).map((k, j) => a.steps[r.from + j].options[k].text).join(r.sep) };
}
/** O que a narração fala depois da escolha. */
function choiceSpeech(o) {
    const w = o.spoken ?? o.why ?? '';
    return o.ok ? (/^(isso|muito bem)/i.test(w) ? w : `Isso! ${w}`.trim()) : `${w ? `Quase. ${w}` : 'Ainda não.'} Tente outra.`;
}
/** Primeira fala da atividade: entra junto com a narração da tela, para uma não cortar a outra. */
function openingSpeech(a) {
    if (!a || a.kind === 'scene')
        return '';
    return a.kind === 'choices' ? (a.steps[0].say ?? '') : 'rounds' in a && a.kind !== 'words' ? a.rounds[0].say : 'say' in a ? (a.say ?? '') : '';
}
const startDialog = (a) => ({ node: a.start, path: [] });
exports.startDialog = startDialog;
function answerDialog(a, s, k) {
    const n = a.nodes[s.node];
    const option = n.options[k];
    return n.end || !option ? s : { node: option.to, path: [...s.path, { say: n.say, option }] };
}
const dialogEnd = (a, s) => a.nodes[s.node].end ?? null;
exports.dialogEnd = dialogEnd;
const startOrder = () => ({ placed: [], wrong: null });
exports.startOrder = startOrder;
/** Toca na próxima peça: a certa entra; a errada avisa e continua na lista. */
function placePiece(a, s, k) {
    if (s.placed.includes(k) || s.placed.length >= a.answer.length)
        return s;
    return a.pieces[k] === a.answer[s.placed.length] ? { placed: [...s.placed, k], wrong: null } : { ...s, wrong: k };
}
const orderFinished = (a, s) => s.placed.length >= a.answer.length;
exports.orderFinished = orderFinished;
const startLine = () => ({ r: 0, placed: [], wrong: null });
exports.startLine = startLine;
function tapLine(a, s, k) {
    const r = a.rounds[s.r];
    const word = (t) => `${t.text}@${t.scale ?? ''}`;
    return { r: s.r, ...placePiece({ kind: 'order', sentence: false, pieces: r.pieces.map(word), answer: r.answer.map(word) }, s, k) };
}
const lineRoundDone = (a, s) => s.placed.length >= a.rounds[s.r].answer.length;
exports.lineRoundDone = lineRoundDone;
const nextLine = (a, s) => ((0, exports.lineRoundDone)(a, s) && s.r < a.rounds.length - 1 ? { r: s.r + 1, placed: [], wrong: null } : s);
exports.nextLine = nextLine;
/** Por que a peça tocada ainda não entra. */
const lineHint = (a, s) => s.wrong === null ? '' : a.rounds[s.r].answer.some((t) => t.text === a.rounds[s.r].pieces[s.wrong].text) ? 'Esse vem depois. Tente outro.' : 'Esse não entra. Tente outro.';
exports.lineHint = lineHint;
const startPairs = () => ({ r: 0, left: null, right: null, done: [], wrong: null });
exports.startPairs = startPairs;
/** Toca de um lado (dá para começar por qualquer um): com um de cada, confere o par. */
function tapPair(a, s, side, k) {
    if (s.done.some((d) => d[side === 'left' ? 0 : 1] === k))
        return s;
    const now = { ...s, wrong: null, [side]: s[side] === k ? null : k };
    if (now.left === null || now.right === null)
        return now;
    const round = a.rounds[s.r];
    const pair = [now.left, now.right];
    const ok = round.match[pair[0]] === round.right[pair[1]].text;
    return { ...now, left: null, right: null, ...(ok ? { done: [...s.done, pair] } : { wrong: pair }) };
}
const pairsRoundDone = (a, s) => s.done.length >= a.rounds[s.r].left.length;
exports.pairsRoundDone = pairsRoundDone;
const nextPairs = (a, s) => ((0, exports.pairsRoundDone)(a, s) && s.r < a.rounds.length - 1 ? { ...(0, exports.startPairs)(), r: s.r + 1 } : s);
exports.nextPairs = nextPairs;
const wordsRight = (r, sel) => sel.length === r.hit.length && r.hit.every((h) => sel.includes(h));
exports.wordsRight = wordsRight;
const startKanban = (a) => ({ col: a.cards.map(() => 0), note: null });
exports.startKanban = startKanban;
function moveCard(a, s, k) {
    if (s.col[k] === 2)
        return s;
    if (s.col[k] === 0 && s.col.filter((c) => c === 1).length >= a.wip)
        return { ...s, note: `Só ${a.wip} em andamento por vez. Termine uma antes de começar outra.` };
    const col = s.col.map((c, j) => (j === k ? (c + 1) : c));
    return { col, note: col[k] === 2 ? a.cards[k].done || null : null };
}
const kanbanFinished = (s) => s.col.every((c) => c === 2);
exports.kanbanFinished = kanbanFinished;
