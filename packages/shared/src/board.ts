import { SCHOOL_ART } from './school-art';
import { withDefs } from './svg-defs';
import { htmlToText } from './html-text';

/**
 * Quadro da pergunta nas atividades da Escola: o conteúdo traz um pedacinho de HTML do protótipo; aqui
 * ele vira caixas simples (figura, texto, linha, grade...), que a web e o app desenham igual.
 */
export type Board =
  | { t: 'svg'; svg: string; /** largura máxima */ w: number; /** altura ÷ largura */ ratio: number; label?: string; faded?: boolean }
  | { t: 'text'; text: string; look: 'plain' | 'card' | 'paper' | 'op' | 'small' | 'big' }
  | { t: 'row' | 'col' | 'group'; items: Board[] }
  | { t: 'grid'; cols: number; cell: number; items: Array<Board | null>; /** casa destacada (robô) */ marks?: number[]; lined?: boolean }
  | { t: 'bars'; title?: string; bars: Array<{ value: string; pct: number; icon?: Board }> }
  | { t: 'legend'; items: Array<{ color?: string; text: string }> }
  | { t: 'table'; rows: string[][] }
  | { t: 'color'; color: string }
  | { t: 'comic'; panels: Array<{ who: Token[]; shape: 'talk' | 'think' | 'shout'; balloon?: string; /** balão que falta */ blank?: boolean; caption?: string; sound?: string }> }
  | { t: 'nest'; names: string[]; on: number };

interface El { tag: string; cls: string[]; style: string; attrs: string; kids: Array<El | string>; raw?: string }

const attr = (s: string, name: string) => s.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? '';
function parse(html: string): El {
  const root: El = { tag: 'root', cls: [], style: '', attrs: '', kids: [] };
  const stack = [root];
  for (const [m, svg, close, tag, attrs] of html.matchAll(/(<svg[\s\S]*?<\/svg>)|<(\/)?(\w+)([^>]*)>|[^<]+/g)) {
    const top = stack[stack.length - 1];
    if (svg) { const open = svg.match(/^<svg[^>]*>/)![0]; top.kids.push({ tag: 'svg', cls: attr(open, 'class').split(/\s+/), style: attr(open, 'style'), attrs: open, kids: [], raw: svg }); }
    else if (!tag) top.kids.push(m);
    else if (close) { if (stack.length > 1) stack.pop(); }
    else {
      const el: El = { tag, cls: attr(attrs, 'class').split(/\s+/).filter(Boolean), style: attr(attrs, 'style'), attrs, kids: [] };
      top.kids.push(el);
      if (tag !== 'br') stack.push(el);
    }
  }
  return root;
}

const px = (style: string, prop: string) => Number(style.match(new RegExp(`(?:^|[;\\s(,-])${prop}:\\s*([\\d.]+)px`))?.[1]) || undefined;
const pct = (style: string, prop: string) => Number(style.match(new RegExp(`(?:^|;)${prop}:\\s*([\\d.]+)%`))?.[1]) || undefined;
/** largura padrão de cada desenho do protótipo (o CSS dele) */
const WIDTH: Record<string, number> = { kart: 130, kpz: 130, kmoon: 130, kclock: 150, kbal: 230, ksky: 300, kcb: 58 };

function drawing(e: El, max?: number): Board {
  const box = attr(e.attrs, 'viewBox').split(/[\s,]+/).map(Number);
  const ratio = box.length === 4 && box[2] > 0 ? box[3] / box[2] : 1;
  const share = pct(e.style, 'width');
  const own = px(e.style, 'max-width') ?? px(e.style, 'width') ?? (share && share < 100 ? share * 3 : undefined) ?? (Number(attr(e.attrs, 'width')) || undefined);
  const w = Math.round(Math.min(own ?? WIDTH[e.cls.find((c) => WIDTH[c]) ?? ''] ?? 220, max ?? 320));
  // o tamanho passa a ser da caixa; estilo e classe do protótipo saem
  const svg = withDefs(e.raw!.replace(/^<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${attr(e.attrs, 'viewBox') || '0 0 100 100'}">`));
  return { t: 'svg', svg, w, ratio, ...(attr(e.attrs, 'aria-label') ? { label: attr(e.attrs, 'aria-label') } : {}) };
}

const els = (e: El) => e.kids.filter((k): k is El => typeof k !== 'string');
const has = (e: El, c: string) => e.cls.includes(c);
const textOf = (e: El | string): string => (typeof e === 'string' ? e : e.tag === 'br' ? '\n' : e.tag === 'svg' ? '' : e.kids.map(textOf).join(''));
const words = (e: El) => htmlToText(textOf(e).replace(/</g, '&lt;')).replace(/\n\s+/g, '\n').trim();
const colsOf = (style: string) => Number(style.match(/repeat\((\d+)/)?.[1]) || 5;

function group(items: Array<Board | null>, t: 'row' | 'col' | 'group' = 'col'): Board | null {
  const ok = items.filter((x): x is Board => !!x);
  return ok.length === 0 ? null : ok.length === 1 && t !== 'group' ? ok[0] : { t, items: ok };
}
const text = (s: string, look: Extract<Board, { t: 'text' }>['look']): Board | null => (s ? { t: 'text', text: s, look } : null);

function box(e: El | string, max?: number): Board | null {
  if (typeof e === 'string') return text(htmlToText(e), 'plain');
  if (e.tag === 'svg') return drawing(e, max);
  const inner = (m?: number) => e.kids.map((k) => box(k, m));
  if (has(e, 'kname')) return text(words(e), 'card');
  if (has(e, 'klista')) {
    // o título da lista vem colado no primeiro item
    const title = els(e).find((k) => k.tag === 'b' && e.kids.indexOf(k) === 0);
    return text(title ? `${words(title)}\n${words({ ...e, kids: e.kids.filter((k) => k !== title) })}` : words(e), 'paper');
  }
  if (has(e, 'keq')) return text(words(e), 'plain');
  if (has(e, 'kop')) return text(words(e), 'op');
  if (has(e, 'kqv')) return group(inner(130));
  if (has(e, 'kgrp')) {
    const items = els(e).map((s): Board | null => { const b = group(els(s).map((k) => box(k))); return b?.t === 'svg' && has(s, 'out') ? { ...b, faded: true } : b; });
    return { t: 'grid', cols: colsOf(e.style), cell: 40, items };
  }
  if (has(e, 'krobo')) {
    const cells = els(e);
    return { t: 'grid', cols: colsOf(e.style), cell: 44, lined: true, marks: cells.flatMap((c, k) => (has(c, 'st') ? [k] : [])), items: cells.map((c) => group(c.kids.map((k) => box(k, 40)))) };
  }
  if (has(e, 'kgps') || has(e, 'kaddv') || has(e, 'kmil')) return group(inner(has(e, 'kaddv') ? 110 : undefined), 'row');
  if (has(e, 'kseq')) return group(els(e).map((x) => (els(x).length ? group(x.kids.map((k) => box(k, 50))) : text(words(x), 'op'))), 'row');
  if (has(e, 'kgp')) return group(inner(), 'group');
  if (has(e, 'kcash')) return group(inner(92), 'row');
  if (has(e, 'kprice')) return group(e.kids.map((k) => (typeof k !== 'string' && k.tag === 'b' ? text(words(k), 'card') : box(k, 70))), 'row');
  if (has(e, 'kbars')) {
    const bars = els(els(e).find((k) => has(k, 'kbr')) ?? e).filter((k) => has(k, 'kbc')).map((c) => {
      const part = (cls: string) => els(c).find((k) => has(k, cls));
      const bar = els(c).find((k) => k.tag === 'i');
      const icon = part('kbi') && group(part('kbi')!.kids.map((k) => (typeof k === 'string' ? text(htmlToText(k), 'small') : box(k, 42))));
      return { value: part('kbn') ? words(part('kbn')!) : '', pct: (bar && pct(bar.style, 'height')) ?? 0, ...(icon ? { icon } : {}) };
    });
    const title = els(e).find((k) => has(k, 'kbt'));
    return { t: 'bars', bars, ...(title ? { title: words(title) } : {}) };
  }
  if (has(e, 'kleg')) return { t: 'legend', items: els(e).map((s) => { const c = els(s).find((k) => k.tag === 'i')?.style.match(/background:\s*(#[0-9a-f]{3,8})/i)?.[1]; return { text: words(s), ...(c ? { color: c } : {}) }; }) };
  if (has(e, 'knest')) {
    const names: string[] = []; let on = -1;
    for (let k = els(e)[0]; k; k = els(k).find((x) => x.tag === 'div')!) { if (has(k, 'on')) on = names.length; names.push(words(els(k).find((x) => x.tag === 'b') ?? k)); }
    return { t: 'nest', names, on };
  }
  if (e.tag === 'table') return { t: 'table', rows: els(e).flatMap((r) => (r.tag === 'tr' ? [r] : els(r))).map((r) => els(r).map(words)) };
  const color = !e.kids.length && e.style.match(/background:\s*(#[0-9a-f]{3,8})/i)?.[1];
  if (color) return { t: 'color', color };
  if (px(e.style, 'font-size') && px(e.style, 'font-size')! < 15) return text(words(e), 'small');
  // sem figura nem caixa conhecida: o texto inteiro, sem quebrar em pedaços
  return e.tag !== 'root' && !els(e).some((k) => k.tag !== 'br' && k.tag !== 'b' && k.tag !== 'span') ? text(words(e), 'plain') : group(inner(), /display:\s*flex/.test(e.style) ? 'row' : 'col');
}

/** HTML do protótipo em caixas; null = não há o que mostrar. */
export const boardOf = (html: string | null | undefined): Board | null => (html ? box(parse(html)) : null);

/** Só os textos do quadro. */
export const boardText = (b: Board): string => (b.t === 'text' ? b.text : 'items' in b && b.t !== 'legend' ? b.items.map((x) => (x ? boardText(x) : '')).filter(Boolean).join(' ') : '');

export interface Token { text: string; /** desenho, quando o conteúdo cita uma figura pela chave */ svg?: string; /** tamanho relativo ("bola@.38") */ scale?: number; gender?: 'a' | 'o' }
/** Resposta, peça ou item: figura ("gato", "bola@.38") ou texto. */
export function tokenOf(v: unknown): Token {
  const raw = typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
  const [key, size] = raw.split('@');
  if (!Object.prototype.hasOwnProperty.call(SCHOOL_ART, key)) return { text: raw };
  const [name, gender, svg] = SCHOOL_ART[key];
  const scale = Number(size);
  const word = scale && scale < 1 ? (scale < 0.5 ? ' bem menor' : ' menor') : '';
  return { text: name + word, gender, svg: withDefs(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${svg}</svg>`), ...(scale ? { scale } : {}) };
}
