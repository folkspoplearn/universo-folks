"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isGame = exports.GAME_BUILDERS = exports.simResult = exports.startSim = exports.burnLamp = exports.setParallel = exports.addPart = exports.startCircuit = exports.PARTS = exports.nextPixel = exports.wrongPixel = exports.paint = exports.startPixel = exports.nextPassword = exports.dropPiece = exports.addPiece = exports.startPassword = exports.PASSWORD_MAX = exports.screensIn = exports.clearSlot = exports.startDay = exports.storedIn = exports.pickFile = exports.startDesk = exports.nearNumbers = exports.nextCount = exports.allCounted = exports.tapThing = exports.startCount = exports.startMemory = exports.nextMaze = exports.undoCommand = exports.addCommand = exports.startMaze = exports.DIRS = exports.nextSpot = exports.startSpot = void 0;
exports.tapSpot = tapSpot;
exports.walkMaze = walkMaze;
exports.runMaze = runMaze;
exports.mazeCells = mazeCells;
exports.turnCard = turnCard;
exports.pickCount = pickCount;
exports.dropIn = dropIn;
exports.addToDay = addToDay;
exports.checkDay = checkDay;
exports.passwordStrength = passwordStrength;
exports.checkPassword = checkPassword;
exports.checkPixels = checkPixels;
exports.flipSwitch = flipSwitch;
exports.circuitText = circuitText;
exports.circuitBoard = circuitBoard;
exports.moveSim = moveSim;
const board_1 = require("./board");
const narration_1 = require("./narration");
const raw_1 = require("./raw");
const school_scenes_1 = require("./school-scenes");
const svg_defs_1 = require("./svg-defs");
const good = (v, fallback = '') => {
    const say = (0, raw_1.str)(v) || fallback;
    return { ok: true, text: (0, narration_1.withoutMarks)(say).replace(/^isso!\s*/i, ''), say: /^(isso|muito bem)/i.test(say) ? say : `Isso! ${say}`.trim() };
};
const bad = (text, say) => ({ ok: false, text, ...(say ? { say } : {}) });
const lower = (s) => s.toLowerCase();
const upFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** resolveu a rodada: a última encerra o jogo */
const solved = (total, r, note) => ({ hit: true, note, done: r >= total - 1 });
function spot(sc, rounds) {
    const s = Object.prototype.hasOwnProperty.call(school_scenes_1.SCENES, sc) ? school_scenes_1.SCENES[sc] : null;
    if (!s || !rounds.length || rounds.some((r) => !s.names[r.id]))
        return null;
    return {
        kind: 'spot', w: s.w, h: s.h, rounds,
        svg: (0, svg_defs_1.withDefs)(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.w} ${s.h}">${s.svg}</svg>`),
        spots: s.spots.map(([id, x, y, r]) => ({ id, x, y, r, name: s.names[id] })),
    };
}
const startSpot = () => ({ r: 0, hit: false, note: null, done: false, found: [] });
exports.startSpot = startSpot;
function tapSpot(a, s, k) {
    if (s.hit)
        return s;
    const r = a.rounds[s.r];
    const p = a.spots[k];
    if (p.id === r.id)
        return { ...s, ...solved(a.rounds.length, s.r, good(r.fb)), found: [...s.found, p.id] };
    return { ...s, note: bad(`Você tocou n${p.name}. ${r.miss}`) };
}
const nextSpot = (s) => (s.hit && !s.done ? { ...(0, exports.startSpot)(), r: s.r + 1, found: s.found } : s);
exports.nextSpot = nextSpot;
exports.DIRS = {
    L: { arrow: '←', name: 'para a esquerda', d: [-1, 0] }, U: { arrow: '↑', name: 'para cima', d: [0, -1] },
    D: { arrow: '↓', name: 'para baixo', d: [0, 1] }, R: { arrow: '→', name: 'para a direita', d: [1, 0] },
};
const cellOf = (v) => [(0, raw_1.num)((0, raw_1.arr)(v)[0]), (0, raw_1.num)((0, raw_1.arr)(v)[1])];
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const inList = (list, c) => list.some((x) => same(x, c));
const blocked = (r, c) => (c[0] < 0 || c[1] < 0 || c[0] >= r.w || c[1] >= r.h ? 'edge' : inList(r.walls, c) ? 'wall' : null);
const step = (c, d) => [c[0] + exports.DIRS[d].d[0], c[1] + exports.DIRS[d].d[1]];
const the = (t) => `${t.gender === 'a' ? 'a' : 'o'} ${t.text}`;
const startMaze = (a, r = 0) => ({ r, hit: false, note: null, done: false, pos: a.rounds[r].start, cmds: [] });
exports.startMaze = startMaze;
/** Caminho: anda uma casa. */
function walkMaze(a, s, d) {
    const r = a.rounds[s.r];
    if (s.hit)
        return s;
    const to = step(s.pos, d);
    if (blocked(r, to))
        return { ...s, note: bad(`${upFirst(exports.DIRS[d].name)} não dá para passar.`) };
    if (same(to, r.goal))
        return { ...s, pos: to, ...solved(a.rounds.length, s.r, { ok: true, text: (0, narration_1.withoutMarks)(r.fb), say: r.fb }) };
    return { ...s, pos: to, note: null };
}
const addCommand = (a, s, d) => (s.hit || s.cmds.length >= a.rounds[s.r].max ? s : { ...s, cmds: [...s.cmds, d], pos: a.rounds[s.r].start, note: null });
exports.addCommand = addCommand;
const undoCommand = (a, s) => (s.hit ? s : { ...s, cmds: s.cmds.slice(0, -1), pos: a.rounds[s.r].start, note: null });
exports.undoCommand = undoCommand;
/** Robô: o caminho inteiro (a tela anima) e como termina. */
function runMaze(a, s) {
    const r = a.rounds[s.r];
    const path = [r.start];
    const end = (note) => ({ path, state: { ...s, pos: path[path.length - 1], note } });
    for (const [i, d] of s.cmds.entries()) {
        const to = step(path[path.length - 1], d);
        const hit = blocked(r, to);
        if (hit)
            return end(bad(hit === 'wall' ? `Opa! No comando ${i + 1}, o robô bateu n${the(r.wall)}. Conserte os comandos.` : `Opa! No comando ${i + 1}, o robô ia sair do tabuleiro. Conserte os comandos.`));
        path.push(to);
    }
    if (!same(path[path.length - 1], r.goal))
        return end(bad('O robô parou fora da estrela. Mude os comandos e rode de novo.'));
    if (r.items.some((c) => !inList(path, c)))
        return end(bad(`O robô chegou, mas faltou pegar ${the(r.item)}. Mude o caminho.`));
    return { path, state: { ...s, pos: r.goal, ...solved(a.rounds.length, s.r, good(r.fb)) } };
}
const nextMaze = (a, s) => (s.hit && !s.done ? (0, exports.startMaze)(a, s.r + 1) : s);
exports.nextMaze = nextMaze;
/** O que há em cada casa, linha por linha. `path` = casas já visitadas nesta corrida. */
function mazeCells(r, pos, path = []) {
    return Array.from({ length: r.w * r.h }, (_, i) => {
        const c = [i % r.w, Math.floor(i / r.w)];
        const me = same(c, pos);
        const goal = same(c, r.goal);
        const token = me ? r.me : inList(r.walls, c) ? r.wall : inList(r.items, c) && !inList(path, c) ? r.item : goal ? r.to : null;
        return { token, goal, me, trail: !me && inList(path, c), label: `linha ${c[1] + 1}, coluna ${c[0] + 1}: ${token?.text ?? 'livre'}` };
    });
}
const mazeRounds = (w, make) => (0, raw_1.recs)(w.rounds).map(make);
const startMemory = () => ({ open: [], found: [], note: null, done: false });
exports.startMemory = startMemory;
/** Vira uma carta. Duas diferentes ficam à mostra até o próximo toque. */
function turnCard(a, s, k) {
    const c = a.cards[k];
    if (s.found.includes(c.p) || (s.open.length < 2 && s.open.includes(k)))
        return s;
    const open = s.open.length >= 2 ? [k] : [...s.open, k];
    if (open.length < 2)
        return { ...s, open, note: null };
    const first = a.cards[open[0]];
    if (first.p !== c.p)
        return { ...s, open, note: bad('Não é par. Lembre onde elas estão e vire outra.', c.say) };
    const found = [...s.found, c.p];
    return { open: [], found, note: good(`${first.t.text} e ${c.t.text} formam par.`), done: found.length === a.pairs };
}
const startCount = (r = 0) => ({ r, hit: false, note: null, done: false, tapped: [], wrong: [] });
exports.startCount = startCount;
const tapThing = (s, k) => (s.hit || s.tapped.includes(k) ? s : { ...s, tapped: [...s.tapped, k], note: null });
exports.tapThing = tapThing;
const allCounted = (a, s) => s.tapped.length >= a.rounds[s.r].n;
exports.allCounted = allCounted;
function pickCount(a, s, v) {
    const { n } = a.rounds[s.r];
    if (s.hit || !(0, exports.allCounted)(a, s) || s.wrong.includes(v))
        return s;
    return v === n ? { ...s, ...solved(a.rounds.length, s.r, good(`São ${n}.`)) } : { ...s, wrong: [...s.wrong, v], note: bad('Quase. Olhe os números nas figuras e conte de novo.') };
}
const nextCount = (s) => (s.hit && !s.done ? (0, exports.startCount)(s.r + 1) : s);
exports.nextCount = nextCount;
/** Três números, com o certo entre vizinhos. */
const nearNumbers = (n, seed) => (0, raw_1.steadyShuffle)([n, n + 1, n > 1 ? n - 1 : n + 2], seed);
exports.nearNumbers = nearNumbers;
const startDesk = () => ({ sel: null, placed: [], wrong: null, note: null, done: false });
exports.startDesk = startDesk;
const pickFile = (s, k) => (s.placed.includes(k) ? s : { ...s, sel: s.sel === k ? null : k, wrong: null, note: null });
exports.pickFile = pickFile;
function dropIn(a, s, folder) {
    if (s.done)
        return s;
    if (s.sel === null)
        return { ...s, note: bad('Primeiro toque em uma coisa para guardar.') };
    const f = a.files[s.sel];
    if (f.folder !== folder)
        return { ...s, wrong: folder, note: bad(`Aqui é lugar de ${lower(a.folders[folder].name)}. Tente outro.`) };
    const placed = [...s.placed, s.sel];
    const done = placed.length === a.files.length;
    return { sel: null, placed, wrong: null, done, note: done ? a.end : good(f.why) };
}
/** "2 guardados" */
const storedIn = (a, s, folder) => { const n = s.placed.filter((k) => a.files[k].folder === folder).length; return `${n} guardado${n === 1 ? '' : 's'}`; };
exports.storedIn = storedIn;
const SCREENS = ['tablet', 'tv', 'controle', 'celular', 'monitor'];
const MOVES = ['bola', 'pipa', 'bicicleta', 'corda'];
const startDay = (a) => ({ day: a.slots.map(() => null), over: [], note: null, done: false });
exports.startDay = startDay;
function addToDay(s, chip) {
    const i = s.day.indexOf(null);
    return s.done || i < 0 ? s : { ...s, day: s.day.map((v, k) => (k === i ? chip : v)), over: [], note: null };
}
const clearSlot = (s, i) => (s.done ? s : { ...s, day: s.day.map((v, k) => (k === i ? null : v)), over: [], note: null });
exports.clearSlot = clearSlot;
const screensIn = (a, s) => s.day.filter((k) => k !== null && a.chips[k].screen).length;
exports.screensIn = screensIn;
function checkDay(a, s) {
    if (s.done || s.day.includes(null))
        return s;
    const over = s.day.flatMap((k, i) => (a.chips[k].screen ? [i] : []));
    if (over.length > a.max)
        return { ...s, over, note: bad(`${over.length} vezes de tela é demais. Toque em uma tela para tirar e coloque uma brincadeira no lugar.`) };
    if (a.needMove && !s.day.some((k) => a.chips[k].move))
        return { ...s, over: [], note: bad('Ficou sem nenhuma brincadeira de mexer o corpo. Toque em uma atividade para tirar e coloque a bola, a pipa ou a bicicleta.') };
    return { ...s, over: [], note: a.end, done: true };
}
exports.PASSWORD_MAX = 5;
const startPassword = (r = 0) => ({ r, hit: false, note: null, done: false, picked: [] });
exports.startPassword = startPassword;
const addPiece = (s, k) => (s.hit || s.picked.includes(k) || s.picked.length >= exports.PASSWORD_MAX ? s : { ...s, picked: [...s.picked, k], note: null });
exports.addPiece = addPiece;
const dropPiece = (s, k) => (s.hit ? s : { ...s, picked: s.picked.filter((x) => x !== k), note: null });
exports.dropPiece = dropPiece;
/** Força de 0 a 4, como no protótipo; pedaço pessoal ou fácil nunca passa de fraca. */
function passwordStrength(a, s) {
    const chips = s.picked.map((k) => a.rounds[s.r].chips[k]);
    if (!chips.length)
        return { level: 0, label: 'Força da senha', tip: 'Toque nos pedaços.' };
    const text = chips.map((c) => c.text).join('');
    const long = text.length >= 8;
    const cases = /\p{Lu}/u.test(text) && /\p{Ll}/u.test(text);
    const digit = /\d/.test(text);
    const symbol = /[^\p{L}\p{N}\s]/u.test(text);
    const weak = chips.some((c) => c.personal || c.easy);
    const level = Math.max(1, weak ? 1 : [long, cases, digit, symbol].filter(Boolean).length);
    const tip = chips.some((c) => c.personal) ? 'Essa senha tem uma coisa que muita gente sabe sobre você. Tire esse pedaço.'
        : chips.some((c) => c.easy) ? 'Números em sequência são fáceis de adivinhar. Troque esse pedaço.'
            : !long ? 'Ela está curta. Junte mais pedaços.' : !cases ? 'Misture letras grandes e pequenas.' : !digit ? 'Coloque um número.' : !symbol ? 'Coloque um símbolo, como o ponto de exclamação.' : '';
    return { level, label: ['', 'Fraca', 'Fraca', 'Média', 'Forte'][level], tip };
}
function checkPassword(a, s) {
    if (s.hit || !s.picked.length)
        return s;
    const { level, tip } = passwordStrength(a, s);
    return level >= 4 ? { ...s, ...solved(a.rounds.length, s.r, good('Senha forte! Ela mistura letras, número e símbolo. Agora é só não contar para ninguém, só para os seus responsáveis.')) } : { ...s, note: bad(tip) };
}
const nextPassword = (s) => (s.hit && !s.done ? (0, exports.startPassword)(s.r + 1) : s);
exports.nextPassword = nextPassword;
const startPixel = (r = 0) => ({ r, hit: false, note: null, done: false, on: [], row: null });
exports.startPixel = startPixel;
const paint = (s, k) => (s.hit ? s : { ...s, on: s.on.includes(k) ? s.on.filter((x) => x !== k) : [...s.on, k], row: null, note: null });
exports.paint = paint;
const wrongPixel = (r, s, k) => { const w = r.code[0].length; return s.row === Math.floor(k / w) && (r.code[s.row][k % w] === '1') !== s.on.includes(k); };
exports.wrongPixel = wrongPixel;
function checkPixels(a, s) {
    if (s.hit)
        return s;
    const r = a.rounds[s.r];
    const w = r.code[0].length;
    const row = r.code.findIndex((line, y) => [...line].some((c, x) => (c === '1') !== s.on.includes(y * w + x)));
    if (row >= 0)
        return { ...s, row, note: bad(`Confira a linha ${row + 1}: os quadrados marcados estão diferentes do código.`) };
    return { ...s, row: null, ...solved(a.rounds.length, s.r, good(`O código desenhou ${r.spoken}. O computador guarda as imagens assim, com números.`)) };
}
const nextPixel = (s) => (s.hit && !s.done ? (0, exports.startPixel)(s.r + 1) : s);
exports.nextPixel = nextPixel;
exports.PARTS = [{ id: 'pilha', name: 'Pilha' }, { id: 'lamp', name: 'Lâmpada' }, { id: 'chave', name: 'Interruptor' }, { id: 'fio', name: 'Fio' }];
const startCircuit = () => ({ parts: [], closed: false, parallel: false, burnt: false, tested: [], note: null, done: false });
exports.startCircuit = startCircuit;
const addPart = (s, p) => (s.parts.includes(p) ? s : { ...s, parts: [...s.parts, p] });
exports.addPart = addPart;
function flipSwitch(s) {
    if (!s.parts.includes('chave'))
        return s;
    const n = { ...s, closed: !s.closed };
    return { ...n, done: s.done || lit(n) };
}
const lit = (s) => s.closed && exports.PARTS.every((p) => s.parts.includes(p.id));
const testLamp = (s) => {
    const m = s.parallel ? 'p' : 's';
    const tested = s.burnt && !s.tested.includes(m) ? [...s.tested, m] : s.tested;
    return { ...s, tested, done: tested.length === 2 };
};
const setParallel = (s, parallel) => testLamp({ ...s, parallel });
exports.setParallel = setParallel;
const burnLamp = (s) => testLamp({ ...s, burnt: !s.burnt });
exports.burnLamp = burnLamp;
/** O que está acontecendo no circuito agora. */
function circuitText(a, s) {
    if (a.two) {
        if (s.parallel)
            return s.burnt ? 'Em paralelo, cada lâmpada tem o seu caminho. Uma queimou e a outra continua acesa.' : 'Em paralelo, cada lâmpada recebe a energia inteira: as duas brilham forte.';
        return s.burnt ? 'Em série, a corrente tem um caminho só. Se uma lâmpada queima, o caminho abre e todas apagam.' : 'Em série, as duas lâmpadas dividem a energia da pilha: cada uma brilha menos.';
    }
    const has = (p) => s.parts.includes(p);
    return lit(s) ? 'Acendeu! A corrente sai da pilha, passa pela lâmpada e volta. O caminho está fechado.'
        : !has('pilha') ? 'Sem pilha, não há energia para empurrar a corrente.'
            : !has('lamp') ? 'Falta a lâmpada: é ela que transforma a energia elétrica em luz.'
                : !has('fio') ? 'Tem um buraco no caminho. Falta um fio para fechar a volta.'
                    : !has('chave') ? 'Falta o interruptor para ligar e desligar.'
                        : 'Tudo no lugar, mas o interruptor está aberto. Feche o interruptor.';
}
const wire = (d, on) => `<path d="${d}" fill="none" stroke="#5b667c" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>${on ? `<path d="${d}" fill="none" stroke="#ffd23d" stroke-width="3" stroke-linecap="round" stroke-dasharray="3 11"/>` : ''}`;
const lamp = (x, y, lv, burnt = false) => `${lv > 0 ? `<circle cx="${x}" cy="${y - 14}" r="${24 + lv * 14}" fill="url(#k_glow)" opacity="${0.5 + lv * 0.5}"/>` : ''}<rect x="${x - 7}" y="${y - 4}" width="14" height="10" rx="2" fill="url(#k_bat)"/><circle cx="${x}" cy="${y - 16}" r="15" fill="${burnt ? '#3a3f4c' : lv > 0 ? 'url(#k_Y)' : '#b9c4d6'}" stroke="#7c8799" stroke-width="1.5"/>${burnt ? `<path d="M${x - 6} ${y - 22}l12 12M${x + 6} ${y - 22}l-12 12" stroke="#ff7a85" stroke-width="2.5" stroke-linecap="round"/>` : `<path d="M${x - 5} ${y - 8}l3-8 2 5 2-5 3 8" fill="none" stroke="${lv > 0 ? '#c97a00' : '#6b7689'}" stroke-width="1.4"/>`}`;
const battery = `<rect x="37" y="72" width="26" height="56" rx="6" fill="url(#k_bat)"/><rect x="37" y="72" width="26" height="16" rx="6" fill="url(#k_O)"/><rect x="45" y="67" width="10" height="6" rx="2" fill="#c9d3e0"/><text x="50" y="85" text-anchor="middle" font-size="13" font-weight="800" fill="#3b2300">+</text><text x="50" y="120" text-anchor="middle" font-size="15" font-weight="800" fill="#dfe6f2">−</text>`;
const slot = (x, y, t) => `<rect x="${x - 34}" y="${y - 15}" width="68" height="30" rx="9" fill="#1b2233" stroke="#8a93a6" stroke-width="1.5" stroke-dasharray="5 5"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" fill="#aab3c5">${t}</text>`;
/** Desenho do circuito no estado atual. */
function circuitBoard(a, s) {
    let body;
    const h = a.two ? 180 : 190;
    if (a.two) {
        const tag = `<text x="${s.parallel ? 150 : 110}" y="${a.two && s.parallel ? 62 : 66}" text-anchor="middle" font-size="10" fill="#aab3c5">lâmpada 1</text>`;
        body = (s.parallel
            ? wire('M50 72V40H250V160H50V128', true) + wire('M90 40V112H210V40', true) + lamp(150, 40, s.burnt ? 0 : 1, s.burnt) + lamp(150, 112, 1)
            : wire('M50 72V40H250V160H50V128', !s.burnt) + lamp(110, 40, s.burnt ? 0 : 0.45, s.burnt) + lamp(190, 40, s.burnt ? 0 : 0.45)) + battery + tag;
    }
    else {
        const on = lit(s);
        const has = (p) => s.parts.includes(p);
        body = wire('M50 72V40H132', on) + wire('M168 40H250V84', on) + wire('M250 128V160H200', on) + wire('M100 160H50V128', on)
            + (has('fio') ? wire('M200 160H100', on) : slot(150, 160, 'fio')) + (has('pilha') ? battery : slot(50, 100, 'pilha'))
            + (has('lamp') ? wire('M132 40H168', on) + lamp(150, 40, on ? 1 : 0) : slot(150, 40, 'lâmpada'))
            + (has('chave') ? `<circle cx="250" cy="86" r="5" fill="#c9d3e0"/><circle cx="250" cy="126" r="5" fill="#c9d3e0"/><path d="M250 126L${s.closed ? '250 86' : '226 92'}" stroke="#ffb020" stroke-width="6" stroke-linecap="round"/>` : slot(250, 106, 'interruptor'));
    }
    return { t: 'svg', w: 340, ratio: h / 310, label: circuitText(a, s), svg: (0, svg_defs_1.withDefs)(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -10 310 ${h}">${body}</svg>`) };
}
const startSim = (a) => ({ at: a.controls.map((c) => c.start), moves: 0, note: null, done: false });
exports.startSim = startSim;
function moveSim(a, s, control, by) {
    const to = s.at[control] + by;
    if (to < 0 || to >= a.controls[control].stops.length)
        return s;
    const moves = s.moves + 1;
    return { ...s, at: s.at.map((v, k) => (k === control ? to : v)), moves, done: s.done || moves >= a.moves };
}
const simResult = (a, s) => a.calc(s.at.map((i, k) => a.controls[k].stops[i].value));
exports.simResult = simResult;
/** 1234.5 → "1.234,5" (o app não tem toLocaleString em todo aparelho) */
const br = (v, d = 0) => { const [i, f] = v.toFixed(d).split('.'); const n = i.replace(/\B(?=(\d{3})+$)/g, '.'); return f && Number(f) ? `${n},${f.replace(/0+$/, '')}` : n; };
const reais = (v) => { const [i, f] = v.toFixed(2).split('.'); return `R$ ${i.replace(/\B(?=(\d{3})+$)/g, '.')},${f}`; };
const SIMS = {
    e_kwh: {
        note: 'Potências típicas: lâmpada LED 9 W · TV 100 W · geladeira 150 W · ar-condicionado 1.400 W · chuveiro elétrico 5.500 W.',
        controls: [
            { label: 'Potência do aparelho', start: 7, stops: [9, 100, 150, 500, 1000, 1400, 3000, 5500].map((value) => ({ value, text: `${br(value)} W` })) },
            { label: 'Uso por dia', start: 3, stops: [5, 10, 20, 40, 60, 120, 240, 480, 600].map((value) => ({ value, text: value < 60 ? `${value} min` : `${value / 60} h` })) },
            { label: 'Preço do kWh', start: 4, stops: [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3].map((value) => ({ value, text: reais(value) })) },
        ],
        calc([w, min, price]) {
            const hours = (min / 60) * 30;
            const kwh = (w / 1000) * hours;
            const cost = kwh * price;
            const bars = [{ label: 'Este aparelho', v: kwh }, { label: 'Lâmpada LED, 5 h por dia', v: 1.35 }, { label: 'TV, 4 h por dia', v: 12 }];
            const top = Math.max(...bars.map((b) => b.v));
            return {
                title: 'Custo em 30 dias', big: reais(cost), tone: cost > 80 ? 'b' : cost > 25 ? 'm' : 'g',
                text: `Energia = potência × tempo. ${br(w / 1000, w < 100 ? 3 : 2)} kW × ${br(hours, 1)} h no mês = ${br(kwh, 1)} kWh.`,
                bars: bars.map((b) => ({ label: b.label, value: `${br(b.v, 1)} kWh`, pct: (b.v / top) * 100 })),
            };
        },
    },
};
/** Só figuras que existem: com uma faltando, o jogo não abre (e a tela segue com o texto da aula). */
const art = (key) => { const t = (0, board_1.tokenOf)(key); return t.svg ? t : null; };
const letterSay = (t) => school_scenes_1.LETTER_NAMES[t.text] ?? t.text;
exports.GAME_BUILDERS = {
    KHOT: (w) => spot((0, raw_1.str)(w.sc), (0, raw_1.recs)(w.rounds).map((r) => ({ id: (0, raw_1.str)(r.id), ask: (0, narration_1.withoutMarks)((0, raw_1.str)(r.t) || (0, raw_1.str)(r.say)), say: (0, raw_1.str)(r.say) || (0, raw_1.str)(r.t), fb: (0, raw_1.str)(r.fb), miss: 'Tente de novo.' }))),
    KSCENE: (w) => spot('parque', (0, raw_1.arr)(w.finds).map(raw_1.str).map((id) => {
        const t = (0, board_1.tokenOf)(id);
        return { id, ask: 'Leia a palavra e toque no desenho.', word: t.text.toUpperCase(), say: `Leia a palavra e ache na cena: ${t.text}.`, fb: `Você achou ${the(t)}.`, miss: `Procure ${the(t)}.` };
    })),
    KROBO(w) {
        const [me, to] = [(0, board_1.tokenOf)('robo'), (0, board_1.tokenOf)('estrela')];
        const rounds = mazeRounds(w, (r) => ({ w: (0, raw_1.num)(r.n, 5), h: (0, raw_1.num)(r.n, 5), start: cellOf(r.start), goal: cellOf(r.goal), walls: (0, raw_1.arr)(r.w).map(cellOf), items: (0, raw_1.arr)(r.get).map(cellOf), me, to, wall: art(r.wk) ?? (0, board_1.tokenOf)('arvore'), item: art(r.gk) ?? (0, board_1.tokenOf)('maca'), say: (0, raw_1.str)(r.say), fb: (0, raw_1.str)(r.fb), max: (0, raw_1.num)(r.max, 10) }));
        return rounds.length ? { kind: 'maze', program: true, rounds } : null;
    },
    KPATH(w) {
        const rounds = mazeRounds(w, (r) => ({ w: (0, raw_1.num)((0, raw_1.arr)(r.g)[0], 4), h: (0, raw_1.num)((0, raw_1.arr)(r.g)[1], 4), start: cellOf(r.a), goal: cellOf(r.b), walls: (0, raw_1.arr)(r.w).map(cellOf), items: [], me: art(r.me) ?? (0, board_1.tokenOf)('crianca'), to: art(r.to) ?? (0, board_1.tokenOf)('escola'), wall: art(r.ob) ?? (0, board_1.tokenOf)('arvore'), item: (0, board_1.tokenOf)('maca'), say: (0, raw_1.str)(r.say), fb: (0, raw_1.str)(r.fb) || 'Você chegou!', max: 99 }));
        return rounds.length ? { kind: 'maze', program: false, rounds } : null;
    },
    KMEM(w) {
        const pairs = (0, raw_1.arr)(w.pairs).map(raw_1.arr).map((p) => [(0, board_1.tokenOf)(p[0]), (0, board_1.tokenOf)(p[1])]);
        const cards = pairs.flatMap((p, i) => p.map((t) => ({ p: i, t, say: letterSay(t) })));
        return pairs.length > 1 ? { kind: 'memory', pairs: pairs.length, cards: (0, raw_1.steadyShuffle)(cards, cards.map((c) => c.t.text).join('|')), say: 'Jogo da memória. Ache a letra e a figura que começa com ela.' } : null;
    },
    KCOUNT(w) {
        const rounds = (0, raw_1.recs)(w.rounds).map((r) => { const n = (0, raw_1.num)(r.n); return { token: (0, board_1.tokenOf)(r.k), n, options: (0, exports.nearNumbers)(n, `${(0, raw_1.str)(r.k)}${n}`), say: 'Toque em cada figura para contar. Depois, toque no número.' }; }).filter((r) => r.n > 0 && r.token.svg);
        return rounds.length ? { kind: 'count', rounds } : null;
    },
    KDESK(w) {
        const folders = (0, raw_1.arr)(w.folders).map(raw_1.arr).map((f) => ({ token: art(f[0]) ?? (0, board_1.tokenOf)('pasta'), name: (0, raw_1.str)(f[1]) }));
        const files = (0, raw_1.arr)(w.files).map(raw_1.arr).map((f) => ({ token: (0, board_1.tokenOf)(f[0]), name: (0, raw_1.str)(f[2]) || (0, board_1.tokenOf)(f[0]).text, folder: (0, raw_1.num)(f[1], -1), why: (0, raw_1.str)(f[3]) || 'No lugar certo.' }));
        if (folders.length < 2 || !files.length || files.some((f) => !folders[f.folder]))
            return null;
        return { kind: 'desk', title: (0, raw_1.str)(w.win), say: (0, raw_1.str)(w.say) || 'Toque em uma coisa e depois no lugar certo.', folders, files, end: { title: (0, raw_1.str)(w.end) || 'Tudo no lugar!', ...good(w.endSay, 'Muito bem! Cada coisa no seu lugar.') } };
    },
    KTELA(w) {
        const chips = (0, raw_1.arr)(w.chips).map(raw_1.str).map((k) => ({ token: (0, board_1.tokenOf)(k), screen: SCREENS.includes(k), move: MOVES.includes(k) }));
        const slots = (0, raw_1.arr)(w.slots).map(raw_1.str);
        return chips.length && slots.length ? { kind: 'day', say: (0, raw_1.str)(w.say), slots, chips, max: (0, raw_1.num)(w.max, 2), needMove: w.move === true, end: { title: (0, raw_1.str)(w.end) || 'Dia equilibrado!', ...good(w.fb, 'Tem tela na medida e tem brincadeira.') } } : null;
    },
    KSENHA(w) {
        const rounds = (0, raw_1.recs)(w.rounds).map((r) => ({ say: (0, raw_1.str)(r.say), chips: (0, raw_1.arr)(r.chips).map(raw_1.arr).map((c) => ({ text: (0, raw_1.str)(c[0]), say: (0, raw_1.str)(c[2]) || lower((0, raw_1.str)(c[0])), personal: c[1] === 'p', easy: c[1] === 'e' })) })).filter((r) => r.chips.length);
        return rounds.length ? { kind: 'password', rounds } : null;
    },
    KPIX(w) {
        const rounds = (0, raw_1.recs)(w.rounds).map((r) => ({ code: (0, raw_1.arr)(r.code).map(raw_1.str), name: (0, raw_1.str)(r.name), say: (0, raw_1.str)(r.say), spoken: (0, raw_1.opt)(r.nameSay) ?? lower((0, raw_1.str)(r.name)) })).filter((r) => r.code.length && r.code.every((l) => l.length === r.code[0].length));
        return rounds.length ? { kind: 'pixel', rounds } : null;
    },
    CIRC: () => ({ kind: 'circuit', two: false, say: 'Coloque as peças e feche o interruptor.' }),
    CIRC2: () => ({ kind: 'circuit', two: true, say: 'Teste os dois jeitos e queime a lâmpada 1 em cada um.' }),
    SIM: (w) => (Object.prototype.hasOwnProperty.call(SIMS, (0, raw_1.str)(w.sim)) ? { kind: 'sim', say: 'Mexa nos controles e veja o que muda.', moves: (0, raw_1.num)(w.moves, 3), ...SIMS[(0, raw_1.str)(w.sim)] } : null),
};
const isGame = (v) => (0, raw_1.isRec)(v) && typeof v.kind === 'string' && ['spot', 'maze', 'memory', 'count', 'desk', 'day', 'password', 'pixel', 'circuit', 'sim'].includes(v.kind);
exports.isGame = isGame;
