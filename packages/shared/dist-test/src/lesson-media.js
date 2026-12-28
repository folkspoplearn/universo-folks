"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LESSON_MEDIA_CSS = exports.simPicture = exports.simFrameOf = exports.settleLiveSim = exports.startLiveSim = exports.sceneShown = exports.nextScene = exports.rewindScene = exports.startScene = void 0;
exports.sceneActivityOf = sceneActivityOf;
exports.liveSimOf = liveSimOf;
exports.pickScene = pickScene;
exports.slideLiveSim = slideLiveSim;
exports.simChartSvg = simChartSvg;
const raw_1 = require("./raw");
const MEDIA_ID = /^[A-Za-z0-9_]{1,60}$/;
function sceneActivityOf(w) {
    const rounds = (0, raw_1.arr)(w.rounds).filter(raw_1.isRec).map((r) => ({
        ask: (0, raw_1.str)(r.q), start: (0, raw_1.str)(r.ini), speech: (0, raw_1.str)(r.fala),
        options: (0, raw_1.steadyShuffle)((0, raw_1.arr)(r.opts).map(raw_1.arr).map((o) => ({ text: (0, raw_1.str)(o[0]), scene: (0, raw_1.str)(o[1]), why: (0, raw_1.str)(o[2]), ok: o[3] === 1 || o[3] === true })), (0, raw_1.str)(r.ini) + (0, raw_1.str)(r.q)),
    }));
    const scenes = [...new Set(rounds.flatMap((r) => [r.start, ...r.options.map((o) => o.scene)]))];
    // sem nenhuma opção certa (ou com imagem sem nome), a pessoa ficaria presa: a tela segue só com o texto
    const ready = rounds.length > 0 && scenes.every((id) => MEDIA_ID.test(id)) && rounds.every((r) => r.options.length > 1 && r.options.some((o) => o.ok) && r.options.every((o) => o.text));
    return ready ? { kind: 'scene', who: (0, raw_1.str)(w.who), rounds, scenes } : null;
}
function liveSimOf(w) {
    const sim = (0, raw_1.str)(w.sim);
    return MEDIA_ID.test(sim) ? { kind: 'live-sim', sim, moves: Math.max(1, (0, raw_1.num)(w.moves) || 3) } : null;
}
const startScene = () => ({ r: 0, picked: null, tried: [], done: false });
exports.startScene = startScene;
/** Escolhe e a cena muda. A última certa já conclui a atividade. */
function pickScene(a, s, k) {
    const o = a.rounds[s.r].options[k];
    if (!o || s.picked !== null)
        return s;
    return { ...s, picked: k, tried: [...new Set([...s.tried, k])], done: s.done || (o.ok && s.r === a.rounds.length - 1) };
}
/** Errou: volta para antes da decisão. */
const rewindScene = (a, s) => (s.picked === null || a.rounds[s.r].options[s.picked].ok ? s : { ...s, picked: null });
exports.rewindScene = rewindScene;
const nextScene = (a, s) => (s.picked !== null && a.rounds[s.r].options[s.picked].ok && s.r < a.rounds.length - 1 ? { r: s.r + 1, picked: null, tried: [], done: false } : s);
exports.nextScene = nextScene;
const sceneShown = (a, s) => (s.picked === null ? a.rounds[s.r].start : a.rounds[s.r].options[s.picked].scene);
exports.sceneShown = sceneShown;
const startLiveSim = (m) => { const at = m.controls.map((c) => c.start); return { at, settled: at, moves: 0 }; };
exports.startLiveSim = startLiveSim;
/** Arrasta o controle: o resultado acompanha, mas o ajuste só conta ao soltar (`settleLiveSim`). */
function slideLiveSim(m, s, control, to) {
    const n = m.controls[control]?.labels.length ?? 0;
    const v = Math.min(n - 1, Math.max(0, Math.round(to)));
    return !n || s.at[control] === v ? s : { ...s, at: s.at.map((x, k) => (k === control ? v : x)) };
}
const settleLiveSim = (s) => (s.at.every((v, k) => v === s.settled[k]) ? s : { ...s, settled: s.at, moves: s.moves + 1 });
exports.settleLiveSim = settleLiveSim;
const simFrameOf = (m, s) => m.frames[s.at.join(',')] ?? {};
exports.simFrameOf = simFrameOf;
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const label = (x, y, t, fill, anchor = 'middle', size = 10) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-size="${size}" font-weight="800" fill="${fill}">${esc(t)}</text>`;
/** Cor do conteúdo só entra se for uma cor: o resto da figura é montado aqui. */
const paint = (c, or) => (c && /^#[0-9a-f]{3,8}$/i.test(c) ? c : or);
/** 3000 → "3.000"; 0.909 → "0,9" */
const short = (v) => { const [i, f] = (Math.round(v * 10) / 10).toString().split('.'); return i.replace(/\B(?=(\d{3})+$)/g, '.') + (f ? `,${f}` : ''); };
/** Gráfico simples dos simuladores antigos (chartSVG do protótipo). O conteúdo não traz a unidade: ela está no número grande. */
function simChartSvg(c) {
    const W = 320, H = 150, L = 8, T = 14, IW = W - 2 * L, IH = H - T - 26;
    const wrap = (g, name) => `<svg viewBox="0 0 ${W} ${H}" style="width:100%" role="img" aria-label="${esc(name)}">${g}</svg>`;
    if (c.type === 'bar' && c.bars?.length) {
        const top = Math.max(...c.bars.map((b) => Math.abs(b.v))) || 1;
        const bw = IW / c.bars.length;
        return wrap(c.bars.map((b, i) => {
            const h = Math.max(2, (Math.abs(b.v) / top) * (IH - 14));
            const x = L + i * bw + bw * 0.18;
            return `<rect x="${x.toFixed(1)}" y="${(T + IH - h).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="5" fill="${paint(b.c, '#2fc27a')}"/>${label(x + bw * 0.32, T + IH - h - 4, short(b.v), '#fff')}${label(x + bw * 0.32, H - 8, b.l, '#ab9dbf')}`;
        }).join(''), `Barras: ${c.bars.map((b) => b.l).join(', ')}`);
    }
    if (c.type === 'line' && c.pts?.length) {
        const pts = c.pts, n = pts.length, color = paint(c.c, '#2fc27a');
        const top = Math.max(...pts, c.goal ?? 0) || 1;
        const X = (i) => L + (n < 2 ? 0 : (i / (n - 1)) * IW);
        const Y = (v) => T + IH - (v / top) * (IH - 10);
        const line = pts.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' L');
        const goal = c.goal ? `<line x1="${L}" x2="${W - L}" y1="${Y(c.goal).toFixed(1)}" y2="${Y(c.goal).toFixed(1)}" stroke="#ffd23d" stroke-dasharray="4 4" stroke-width="1.5"/>${label(W - L, Y(c.goal) - 4, c.goalLabel ?? 'meta', '#ffd23d', 'end')}` : '';
        const ticks = (c.ticks ?? []).map(([i, t]) => label(X(i), H - 8, t, '#ab9dbf', i === 0 ? 'start' : i >= n - 1 ? 'end' : 'middle')).join('');
        return wrap(`${goal}<path d="M${line} L${X(n - 1).toFixed(1)} ${T + IH} L${X(0)} ${T + IH}Z" fill="${color}" opacity=".18"/><path d="M${line}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(n - 1).toFixed(1)}" cy="${Y(pts[n - 1]).toFixed(1)}" r="5" fill="${color}" stroke="#fff" stroke-width="2"/>${ticks}`, 'Gráfico de linha');
    }
    return '';
}
/** A figura do quadro: a que veio pronta ou o gráfico. '' = só número e recado. */
const simPicture = (f) => f.html || (f.chart ? simChartSvg(f.chart) : '');
exports.simPicture = simPicture;
/** Estilos que as figuras prontas esperam (classes do protótipo), presos a `.lm` para não vazar na página. */
exports.LESSON_MEDIA_CSS = `
.lm{color:#fff;font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:15px;line-height:1.35;text-align:center}
.lm svg{display:block;max-width:100%}
.lm>svg{width:100%;height:auto;margin:0 auto}
.lm .cvt{display:flex;flex-direction:column;gap:6px;margin:6px 0}
.lm .cvt div{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border-radius:12px;background:rgba(255,255,255,.07)}
.lm .cvt i{opacity:.6;font-style:normal;font-size:13px}.lm .cvt .r{color:#7fd8ff}
.lm .camwrap{position:relative;border-radius:14px;overflow:hidden;line-height:0}.lm .camph{width:100%;height:auto}
.lm .camhud{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-around;background:rgba(0,0,0,.55);padding:5px 0;line-height:1.2}
.lm .camhud span{font-size:12px;font-weight:800;color:#fff}
.lm .meter,.lm .frsvg{width:100%;height:auto}.lm .frsvg{margin:6px auto}
.lm .pers{transform-box:fill-box;transform-origin:50% 100%}.lm .tm{opacity:0}.lm .lid{opacity:0;animation:lmpisca 3.6s infinite}
@keyframes lmpisca{0%,93%,100%{opacity:0}95%,97%{opacity:1}}
.lm .simbig{display:flex;flex-direction:column;align-items:center;border-radius:14px;padding:8px;background:rgba(255,255,255,.06)}
.lm .simbig small{font-size:12px;font-weight:800;color:#ab9dbf;text-transform:uppercase;letter-spacing:.06em}.lm .simbig b{font-size:30px}
.lm .simbig.ok b{color:#2fc27a}.lm .simbig.warn b{color:#ffb020}.lm .simbig.bad b{color:#ff7a85}
.lm .mph{display:block;height:230px;width:auto;max-width:100%;margin:0 auto;border-radius:12px;background:#0f1a33}
`;
