import { arr, isRec, num, str, steadyShuffle, type Raw } from './raw';

/**
 * Atividades com imagem viva da galáxia Para a vida: cena com decisão (`CENA`) e simulador (`SIM`).
 * As imagens não vêm na aula: a tela busca na API só as que ela usa (`/lesson-media`, ADR 0021).
 */
export interface SceneOption { text: string; scene: string; why: string; ok: boolean }
export interface SceneRound { ask: string; start: string; speech: string; options: SceneOption[] }
export interface SceneActivity { kind: 'scene'; who: string; rounds: SceneRound[]; /** todas as cenas da tela, sem repetir */ scenes: string[] }
export interface LiveSimActivity { kind: 'live-sim'; sim: string; moves: number }

const MEDIA_ID = /^[A-Za-z0-9_]{1,60}$/;

export function sceneActivityOf(w: Raw): SceneActivity | null {
  const rounds = arr(w.rounds).filter(isRec).map((r): SceneRound => ({
    ask: str(r.q), start: str(r.ini), speech: str(r.fala),
    options: steadyShuffle(arr(r.opts).map(arr).map((o) => ({ text: str(o[0]), scene: str(o[1]), why: str(o[2]), ok: o[3] === 1 || o[3] === true })), str(r.ini) + str(r.q)),
  }));
  const scenes = [...new Set(rounds.flatMap((r) => [r.start, ...r.options.map((o) => o.scene)]))];
  // sem nenhuma opção certa (ou com imagem sem nome), a pessoa ficaria presa: a tela segue só com o texto
  const ready = rounds.length > 0 && scenes.every((id) => MEDIA_ID.test(id)) && rounds.every((r) => r.options.length > 1 && r.options.some((o) => o.ok) && r.options.every((o) => o.text));
  return ready ? { kind: 'scene', who: str(w.who), rounds, scenes } : null;
}
export function liveSimOf(w: Raw): LiveSimActivity | null {
  const sim = str(w.sim);
  return MEDIA_ID.test(sim) ? { kind: 'live-sim', sim, moves: Math.max(1, num(w.moves) || 3) } : null;
}

// ------------------------------------------------------------------ cena: decidir e ver o que acontece
export interface SceneState { r: number; picked: number | null; tried: number[]; done: boolean }
export const startScene = (): SceneState => ({ r: 0, picked: null, tried: [], done: false });
/** Escolhe e a cena muda. A última certa já conclui a atividade. */
export function pickScene(a: SceneActivity, s: SceneState, k: number): SceneState {
  const o = a.rounds[s.r].options[k];
  if (!o || s.picked !== null) return s;
  return { ...s, picked: k, tried: [...new Set([...s.tried, k])], done: s.done || (o.ok && s.r === a.rounds.length - 1) };
}
/** Errou: volta para antes da decisão. */
export const rewindScene = (a: SceneActivity, s: SceneState): SceneState => (s.picked === null || a.rounds[s.r].options[s.picked].ok ? s : { ...s, picked: null });
export const nextScene = (a: SceneActivity, s: SceneState): SceneState => (s.picked !== null && a.rounds[s.r].options[s.picked].ok && s.r < a.rounds.length - 1 ? { r: s.r + 1, picked: null, tried: [], done: false } : s);
export const sceneShown = (a: SceneActivity, s: SceneState): string => (s.picked === null ? a.rounds[s.r].start : a.rounds[s.r].options[s.picked].scene);

// ------------------------------------------------------------------ simulador
export interface SimChart { type: string; bars?: Array<{ l: string; v: number; c?: string }>; pts?: number[]; c?: string; goal?: number; goalLabel?: string; ticks?: Array<[number, string]> }
export interface SimFrame { big?: { label: string; value: string; tone: 'ok' | 'warn' | 'bad' } | null; html?: string; chart?: SimChart; msg?: string }
export interface SimMedia { note?: string; controls: Array<{ key: string; label: string; labels: string[]; start: number }>; frames: Record<string, SimFrame> }

export interface LiveSimState { at: number[]; /** posições do último ajuste contado */ settled: number[]; moves: number }
export const startLiveSim = (m: SimMedia): LiveSimState => { const at = m.controls.map((c) => c.start); return { at, settled: at, moves: 0 }; };
/** Arrasta o controle: o resultado acompanha, mas o ajuste só conta ao soltar (`settleLiveSim`). */
export function slideLiveSim(m: SimMedia, s: LiveSimState, control: number, to: number): LiveSimState {
  const n = m.controls[control]?.labels.length ?? 0;
  const v = Math.min(n - 1, Math.max(0, Math.round(to)));
  return !n || s.at[control] === v ? s : { ...s, at: s.at.map((x, k) => (k === control ? v : x)) };
}
export const settleLiveSim = (s: LiveSimState): LiveSimState => (s.at.every((v, k) => v === s.settled[k]) ? s : { ...s, settled: s.at, moves: s.moves + 1 });
export const simFrameOf = (m: SimMedia, s: LiveSimState): SimFrame => m.frames[s.at.join(',')] ?? {};

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const label = (x: number, y: number, t: string, fill: string, anchor = 'middle', size = 10) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-size="${size}" font-weight="800" fill="${fill}">${esc(t)}</text>`;
/** Cor do conteúdo só entra se for uma cor: o resto da figura é montado aqui. */
const paint = (c: string | undefined, or: string) => (c && /^#[0-9a-f]{3,8}$/i.test(c) ? c : or);

/** 3000 → "3.000"; 0.909 → "0,9" */
const short = (v: number) => { const [i, f] = (Math.round(v * 10) / 10).toString().split('.'); return i.replace(/\B(?=(\d{3})+$)/g, '.') + (f ? `,${f}` : ''); };

/** Gráfico simples dos simuladores antigos (chartSVG do protótipo). O conteúdo não traz a unidade: ela está no número grande. */
export function simChartSvg(c: SimChart): string {
  const W = 320, H = 150, L = 8, T = 14, IW = W - 2 * L, IH = H - T - 26;
  const wrap = (g: string, name: string) => `<svg viewBox="0 0 ${W} ${H}" style="width:100%" role="img" aria-label="${esc(name)}">${g}</svg>`;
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
    const X = (i: number) => L + (n < 2 ? 0 : (i / (n - 1)) * IW);
    const Y = (v: number) => T + IH - (v / top) * (IH - 10);
    const line = pts.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(' L');
    const goal = c.goal ? `<line x1="${L}" x2="${W - L}" y1="${Y(c.goal).toFixed(1)}" y2="${Y(c.goal).toFixed(1)}" stroke="#ffd23d" stroke-dasharray="4 4" stroke-width="1.5"/>${label(W - L, Y(c.goal) - 4, c.goalLabel ?? 'meta', '#ffd23d', 'end')}` : '';
    const ticks = (c.ticks ?? []).map(([i, t]) => label(X(i), H - 8, t, '#ab9dbf', i === 0 ? 'start' : i >= n - 1 ? 'end' : 'middle')).join('');
    return wrap(`${goal}<path d="M${line} L${X(n - 1).toFixed(1)} ${T + IH} L${X(0)} ${T + IH}Z" fill="${color}" opacity=".18"/><path d="M${line}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(n - 1).toFixed(1)}" cy="${Y(pts[n - 1]).toFixed(1)}" r="5" fill="${color}" stroke="#fff" stroke-width="2"/>${ticks}`, 'Gráfico de linha');
  }
  return '';
}
/** A figura do quadro: a que veio pronta ou o gráfico. '' = só número e recado. */
export const simPicture = (f: SimFrame): string => f.html || (f.chart ? simChartSvg(f.chart) : '');

/** Estilos que as figuras prontas esperam (classes do protótipo), presos a `.lm` para não vazar na página. */
export const LESSON_MEDIA_CSS = `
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
