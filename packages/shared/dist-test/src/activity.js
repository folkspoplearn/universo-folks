"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.kanbanFinished = exports.startKanban = exports.wordsRight = exports.nextPairs = exports.pairsRoundDone = exports.startPairs = exports.lineHint = exports.nextLine = exports.lineRoundDone = exports.startLine = exports.orderFinished = exports.startOrder = exports.dialogEnd = exports.startDialog = exports.choiceSettled = exports.startChoices = exports.ACTIVITY_TYPES = void 0;
exports.steadyShuffle = steadyShuffle;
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
const isRec = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
const opt = (v) => str(v) || undefined;
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
/** Embaralha sempre do mesmo jeito para o mesmo texto: a certa vem primeiro no conteúdo, e a tela não pode trocar a ordem a cada desenho. */
function steadyShuffle(list, seed) {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++)
        h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9;
        const j = ((h ^ (h >>> 13)) >>> 0) % (i + 1);
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}
const mix = (o, seed) => steadyShuffle(o, seed + o.map((x) => x.text).join('|'));
/** [textos], [motivos] e a posição da certa */
const optionsOf = (texts, whys, right = 0) => arr(texts).map((t, k) => ({ text: str(t), ok: k === right, why: opt(arr(whys)[k]) }));
const choices = (a) => a.steps.length && a.steps.every((s) => s.options.length > 1 && s.options.every((o) => o.text)) ? { kind: 'choices', mode: 'right', ...a } : null;
/** "Legal, ético, transparente e seguro": as quatro perguntas, na ordem. */
const ETHICS = ['É legal?', 'É ético?', 'É transparente?', 'É seguro para todos?'];
const BUILDERS = {
    SORTG(w) {
        const groups = arr(w.groups).map(str);
        return choices({ title: 'Onde entra cada um?', steps: arr(w.items).map(arr).map((it) => ({
                text: str(it[0]), inline: true, options: groups.map((g, k) => ({ text: g, ok: k === it[1], why: opt(it[2]) })),
            })) });
    },
    SLOTS(w) {
        const steps = [];
        for (const r of arr(w.rounds).filter(isRec)) {
            const from = steps.length;
            const slots = arr(r.slots).map(arr);
            slots.forEach((s, k) => steps.push({
                tag: str(s[0]), text: opt(r.ctx), quote: opt(r.raw) ?? opt(r.say), options: mix(optionsOf(s[1], s[2]), str(r.ctx ?? r.raw)),
                ...(k === slots.length - 1 ? { result: { label: opt(w.outLab), from, sep: str(w.sep) || ' ' }, after: opt(r.fb) } : {}),
            }));
        }
        return choices({ steps });
    },
    POSE: body,
    PALCO: body,
    LIGA(w) {
        const pairs = arr(w.pairs).map((p) => (isRec(p) ? [p.left, p.right, p.why] : arr(p)));
        return matchSteps(pairs.map((p) => ({ left: str(p[0]), right: str(p[1]), why: opt(p[2]) })));
    },
    LACUNA(w) {
        const steps = [];
        for (const r of arr(w.rounds).filter(isRec)) {
            const gaps = arr(r.gaps).map(str);
            gaps.forEach((g, k) => {
                // lacunas já preenchidas aparecem no texto; a da vez fica em destaque
                let n = 0;
                const text = str(r.t).replace(/_{2,}/g, () => { const i = n++; return i < k ? gaps[i] : i === k ? '［ ? ］' : '____'; });
                steps.push({ text, options: mix(arr(r.bank).map((b) => ({ text: str(b), ok: str(b) === g })), text), ...(k === gaps.length - 1 ? { after: opt(r.fb) } : {}) });
            });
        }
        return choices({ title: 'Complete a frase', steps });
    },
    CRM(w) {
        const lines = arr(w.lines).map(str);
        const conf = arr(w.conf);
        const steps = arr(w.fields).map(arr).map((f) => ({ tag: str(f[0]), heard: lines.slice(0, num(f[4], lines.length)), text: 'O que você registra neste campo?', options: mix(optionsOf(f[1], f[3], num(f[2])), str(f[0])) }));
        if (conf.length)
            steps.push({ tag: 'Confirmar', heard: lines, text: 'Como você confirma antes de encerrar?', options: mix(optionsOf(conf[0], conf[2], num(conf[1])), 'conf') });
        return choices({ title: `Atendimento de ${str(w.cust)} · protocolo ${str(w.prot)}`, steps, win: { text: opt(w.fb) } });
    },
    ETICA4(w) {
        const steps = [];
        for (const r of arr(w.rounds).filter(isRec)) {
            const ans = arr(r.ans);
            ans.forEach((yes, k) => steps.push({
                tag: ETHICS[k], text: str(r.sit), inline: true,
                options: [true, false].map((v) => ({ text: v ? 'Sim' : 'Não', ok: v === yes, why: opt(arr(v === yes ? r.why : r.no)[k]) })),
                ...(k === ans.length - 1 ? { after: opt(r.fb) } : {}),
            }));
        }
        return choices({ title: 'As quatro perguntas', steps, win: { text: opt(w.end) } });
    },
    MEDIDOR(w) {
        return choices({
            mode: 'meter', meter: { label: str(w.unit), start: num(w.start), goal: num(w.goal), unit: '%' }, nextLabel: opt(w.nx),
            steps: arr(w.ev).map(arr).map((e, k) => ({ tag: `${str(w.step) || 'MOMENTO'} ${k + 1}`, text: str(e[0]), options: mix(arr(e[1]).map(arr).map((o) => ({ text: str(o[0]), delta: num(o[1]), ok: num(o[1]) > 0, why: opt(o[2]) })), str(e[0])) })),
            win: { title: opt(w.winSay) ?? opt(w.winT), text: opt(w.fb) }, lose: opt(w.lose),
        });
    },
    BAT(w) {
        const acts = arr(w.acts).map(arr).map((o) => ({ text: str(o[0]), delta: num(o[1]), ok: num(o[1]) > 0, why: opt(o[2]) }));
        return choices({
            mode: 'meter', meter: { label: 'Sua bateria', start: num(w.start), goal: num(w.goal), unit: '%' },
            steps: arr(w.ev).map(arr).map((e, k) => ({ tag: `LIGAÇÃO ${k + 1}`, text: str(e[0]), before: num(e[1]), options: mix(acts, str(e[0])) })),
            win: { title: 'Você chegou bem ao fim do turno', text: opt(w.fb) }, lose: 'A bateria acabou antes do fim do turno. Tente de novo, recarregando entre as ligações.',
        });
    },
    KPI(w) {
        const m = isRec(w.meta) ? w.meta : {};
        return choices({
            mode: 'meter', kpi: { tma: num(m.tma, 300), fcr: num(m.fcr, 80), nps: num(m.nps, 8) },
            steps: arr(w.calls).filter(isRec).map((c, k) => ({ tag: `LIGAÇÃO ${k + 1}`, text: str(c.c), options: mix(arr(c.o).map(arr).map((o) => ({ text: str(o[0]), ok: o[5] === 'g', why: opt(o[4]), kpi: { seconds: num(o[1]), solved: o[2] === true, score: num(o[3]) } })), str(c.c)) })),
            win: { title: 'Indicadores na meta', text: opt(w.fb) }, lose: 'Algum indicador ficou fora da meta. Tente de novo, equilibrando tempo, solução e cuidado.',
        });
    },
    CHAT: dialog,
    DIALOG: dialog,
    ORDEM(w) {
        const list = arr(w.list).map(str).filter(Boolean);
        return order(list, list, false, opt(w.fb));
    },
    TAPW(w) {
        const rounds = arr(w.rounds).filter(isRec).map((r) => ({ words: arr(r.w).map(str), hit: arr(r.hit).map((h) => num(h, -1)).filter((h) => h >= 0), fb: str(r.fb), tip: opt(r.tip) })).filter((r) => r.words.length && r.hit.length);
        return rounds.length ? { kind: 'words', pause: w.gap === true, nextLabel: str(w.nx) || 'Próxima frase', rounds } : null;
    },
    FLIP(w) {
        const cards = arr(w.list).map(arr).map((c) => ({ front: str(c[0]), back: str(c[1]), note: opt(c[2]) })).filter((c) => c.front && c.back);
        const lab = arr(w.lab).map(str);
        return cards.length ? { kind: 'flip', labels: lab.length >= 2 ? [lab[0], lab[1]] : null, cards } : null;
    },
    STEPS(w) {
        const list = arr(w.list).map(str).filter(Boolean);
        return list.length > 1 ? { kind: 'steps', list } : null;
    },
    RESP: (w) => ({ kind: 'breathe', cycles: Math.max(1, Math.min(10, num(w.cycles, 3))), fb: opt(w.fb) }),
    REFLECT(w) {
        const questions = arr(w.qs).map(arr).map((q) => ({ label: str(q[0]), ask: str(q[1]), example: str(q[2]) })).filter((q) => q.ask || q.label);
        return questions.length ? { kind: 'reflect', title: str(w.outT) || 'Sua reflexão', questions } : null;
    },
    KANBAN(w) {
        const cards = arr(w.cards).map(arr).map((c) => ({ text: str(c[0]), due: str(c[1]), done: str(c[2]) })).filter((c) => c.text);
        return cards.length ? { kind: 'kanban', wip: Math.max(1, num(w.wip, 2)), cards, fb: opt(w.fb) } : null;
    },
    XL: sheet,
    EXCEL: sheet,
    // ---- Escola
    KTAP(w) {
        return choices({ title: 'Toque na resposta', steps: arr(w.rounds).filter(isRec).map((r) => {
                const opts = arr(r.o).map(board_1.tokenOf);
                const right = arr(r.o).indexOf(r.ok);
                const title = (0, narration_1.withoutMarks)(str(r.t));
                const ask = (0, narration_1.withoutMarks)(str(r.say));
                const seen = (0, board_1.boardOf)(opt(r.vis));
                return {
                    say: str(r.say) || str(r.t),
                    // a pergunta que já está escrita no quadro não se repete
                    text: seen && (0, board_1.boardText)(seen).toLowerCase() === (ask || title).toLowerCase() ? undefined : ask || title,
                    // o título curto só aparece quando diz algo que a pergunta não diz
                    board: seen ?? (title && ask && !ask.toLowerCase().includes(title.toLowerCase().replace(/[.…?!]+$/, '')) ? { t: 'text', text: title, look: 'plain' } : undefined),
                    cards: opts.some((o) => o.svg) || opts.every((o) => o.text.length <= 16 && o.text.split(/\s/).every((x) => x.length <= 10)),
                    options: opts.map((t, k) => ({
                        text: (0, narration_1.withoutMarks)(t.text), ok: k === right, ...(t.svg ? { token: t } : {}),
                        ...(k === right ? { spoken: opt(r.fb) } : {}),
                        why: k === right ? praise(r.fb) : t.svg ? `${t.gender === 'a' ? 'Essa é a' : 'Esse é o'} ${t.text}.` : undefined,
                    })),
                };
            }) });
    },
    KSORT(w) {
        const ask = str(w.ask);
        const groups = arr(w.b).map(str);
        return choices({ title: ask, steps: arr(w.items).map(arr).map((it) => {
                const item = (0, board_1.tokenOf)(it[0]);
                const say = str(it[3]);
                const hint = (0, narration_1.withoutMarks)(say);
                const plain = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
                return {
                    // a fala vira texto na tela só quando acrescenta algo ao item ("Cabe numa mão. Uma uva.")
                    say: say ? (say.includes('?') ? say : `${say} ${ask}`) : `${item.text}. ${ask}`,
                    item: { ...item, text: (0, narration_1.withoutMarks)(item.text) }, inline: true, text: hint && !plain(item.text).includes(plain(hint)) ? hint : undefined,
                    options: groups.map((g, k) => ({ text: g, ok: k === it[1], why: praise(it[2]), spoken: opt(it[2]) })),
                };
            }) });
    },
    KLINE(w) {
        const rounds = arr(w.rounds).filter(isRec).map((r) => {
            const answer = arr(r.seq).map(board_1.tokenOf);
            const board = (0, board_1.boardOf)(opt(r.vis));
            return { say: str(r.say) || 'Toque na ordem certa.', ...(board ? { board } : {}), answer, pieces: scrambled([...answer, ...arr(r.x).map(board_1.tokenOf)], answer, (t) => t.text), fb: praise(r.fb) ?? '', spoken: str(r.fb) };
        }).filter((r) => r.answer.length > 1);
        return rounds.length ? { kind: 'line', rounds } : null;
    },
    KPAR(w) {
        const rounds = arr(w.rounds).filter(isRec).map((r) => {
            const pairs = arr(r.pairs).map(arr).filter((p) => p.length >= 2).map((p) => [(0, board_1.tokenOf)(p[0]), (0, board_1.tokenOf)(p[1])]);
            const rights = pairs.map((p) => p[1]);
            return {
                title: opt(r.t), say: str(r.say) || 'Forme os pares.', english: r.en === true, why: praise(r.why) ?? '', fb: praise(r.fb) ?? '', spoken: str(r.fb),
                left: pairs.map((p) => p[0]), right: scrambled(rights, rights, (t) => t.text), match: rights.map((t) => t.text),
            };
        }).filter((r) => r.left.length > 1);
        return rounds.length ? { kind: 'pairs', rounds } : null;
    },
};
/** A tela já diz "Isso!": o comentário entra sem repetir. */
function praise(v) {
    return (0, narration_1.withoutMarks)(str(v)).replace(/^isso!\s*/i, '') || undefined;
}
/** Embaralha sem nunca começar pronto. */
function scrambled(pieces, answer, key) {
    let mixed = steadyShuffle(pieces, answer.map(key).join('|'));
    for (let n = 1; n < pieces.length && answer.every((a, k) => key(mixed[k]) === key(a)); n++)
        mixed = [...mixed.slice(1), mixed[0]];
    return mixed;
}
function body(w) {
    return choices({ title: 'Escolha a melhor postura', win: { title: opt(w.ok), text: opt(w.fb) }, steps: arr(w.rows).map(arr).map((r) => ({ tag: str(r[0]), options: mix(optionsOf(r[1], [r[2], r[3]]), str(r[0])) })) });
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
    const rights = steadyShuffle([...new Set(pairs.map((p) => p.right))], pairs.map((p) => p.left).join('|'));
    return choices({ title: 'Qual combina?', steps: pairs.map((p) => ({ text: p.left, options: rights.map((r) => ({ text: r, ok: r === p.right, ...(r === p.right ? { why: p.why } : {}) })) })) });
}
const ENDS = {
    g: { title: 'Boa conversa', text: 'Você ouviu, respondeu com cuidado e chegou a um bom final.' },
    m: { title: 'Quase lá', text: 'Resolveu, mas faltou cuidado em algum ponto. Tente outro caminho.' },
    b: { title: 'A conversa desandou', text: 'Volte e tente de novo, por outro caminho.' },
};
const tone = (v) => (v === 'g' || v === 'm' ? v : 'b');
function dialog(w) {
    const d = isRec(w.dlg) ? w.dlg : null;
    const n = d && isRec(d.n) ? d.n : null;
    if (!d || !n)
        return null;
    const nodes = {};
    for (const [id, x] of Object.entries(n)) {
        if (!isRec(x))
            return null;
        const options = arr(x.opts).map(arr).map((o) => ({ text: str(o[0]), to: str(o[1]), tone: tone(o[2]), why: str(o[3]) }));
        nodes[id] = { say: str(x.say), options: steadyShuffle(options, str(x.say) + id), ...(x.end ? { end: tone(x.end) } : {}) };
    }
    const start = str(d.start);
    // conversa quebrada (aponta para uma fala que não existe) não entra: a pessoa ficaria presa
    if (!nodes[start] || Object.values(nodes).some((x) => !x.end && (!x.options.length || x.options.some((o) => !nodes[o.to]))))
        return null;
    const ends = isRec(d.end) ? d.end : {};
    const end = (t) => { const e = arr(ends[t]); return e.length ? { title: str(e[0]), text: str(e[1]) } : ENDS[t]; };
    const cast = str(d.cast);
    const name = str(d.who) || characters_1.CHARACTERS[cast]?.name || 'Cliente';
    return {
        kind: 'dialog', cast, label: d.call === true ? `${name} · ao telefone` : [name, str(d.role)].filter(Boolean).join(' · '), place: opt(d.place),
        context: str(d.ctx), start, nodes, ends: { g: end('g'), m: end('m'), b: end('b') },
    };
}
/** Atividade de um widget ou simulador; null = o app ainda não sabe desenhar esse formato. */
function activityOf(raw) {
    if (!isRec(raw))
        return null;
    const type = (str(raw.type) || str(raw.id)).toUpperCase();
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
    const cast = isRec(q.simulator) ? str(q.simulator.requestedBy) : '';
    const m = q.visual?.html?.match(/<b>([^<]+)<\/b>\s*“([^<”]+)”/);
    if (activity.kind !== 'sheet' || activity.task.who || !cast || !m)
        return { activity, hideVisual: false };
    return { activity: { kind: 'sheet', task: { ...activity.task, who: { cast, label: (0, visual_1.htmlToText)(m[1]), ask: (0, visual_1.htmlToText)(m[2]) } } }, hideVisual: true };
}
/** Formatos prontos na web e no app (packages/content-ingest usa a mesma lista nos avisos da importação). */
exports.ACTIVITY_TYPES = Object.keys(BUILDERS);
/** "Confere rapidinho": questão solta da tela ou do vídeo, corrigida na hora e sem nota. */
function checkActivityOf(raw) {
    if (!isRec(raw))
        return null;
    const prompt = str(raw.prompt);
    const make = () => {
        switch (raw.type) {
            case 'SINGLE_CHOICE':
            case 'TRUE_FALSE': {
                const options = arr(raw.options).filter(isRec).map((o) => ({ text: str(o.text), ok: o.isCorrect === true, why: opt(o.feedback) }));
                return options.some((o) => o.ok) ? choices({ steps: [{ options: raw.type === 'TRUE_FALSE' ? options : mix(options, prompt), inline: raw.type === 'TRUE_FALSE', after: opt(raw.explanation) }] }) : null;
            }
            case 'CLASSIFY': return BUILDERS.SORTG({ groups: raw.groups, items: arr(raw.items).filter(isRec).map((i) => [i.text, i.group, i.feedback]) });
            case 'MATCH_PAIRS': return matchSteps(arr(raw.pairs).filter(isRec).map((p) => ({ left: str(p.left), right: str(p.right) })));
            case 'ORDER':
            case 'BUILD_SENTENCE': return order(arr(raw.pieces).map(str), arr(raw.answer).map(str), raw.type === 'BUILD_SENTENCE', opt(raw.explanation));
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
    if (!a)
        return '';
    return a.kind === 'choices' ? (a.steps[0].say ?? '') : a.kind === 'line' || a.kind === 'pairs' ? a.rounds[0].say : '';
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
