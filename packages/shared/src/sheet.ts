/**
 * Planilha das cenas de Excel, em dados prontos para desenhar (web e app desenham igual).
 * Calcula as fórmulas que o conteúdo usa, em português (SOMA, MÉDIA, MÁXIMO, MÍNIMO, CONT.VALORES, CONT.NÚM), sem eval.
 */
export interface SheetSpec {
  data: string[][];
  style?: Record<string, { b?: boolean; al?: 'left' | 'center' | 'right'; fmt?: string; fs?: number; bd?: boolean; [k: string]: unknown }>;
  /** destaques: ok (certo), bad (errado), rg (intervalo), sel (seleção) */
  hl?: Record<string, string>;
  cw?: Record<string, number>;
  sel?: string;
  cols?: number;
  /** filtro [coluna, valor] e setas de filtro ligadas */
  flt?: string[];
  fon?: boolean;
  /** congelado: "row" (1ª linha) ou "col" (1ª coluna) */
  frz?: string;
  file?: { name?: string; fmt?: string; saved?: boolean };
  chart?: { type: string; rg: string; title?: string; lab?: boolean; /** coluna em destaque (as outras ficam neutras) */ col?: number; [k: string]: unknown };
  [k: string]: unknown;
}
export type SheetMark = 'ok' | 'bad' | 'range';
export interface SheetCell { ref: string; text: string; align: 'left' | 'center' | 'right'; bold: boolean; big: boolean; border: boolean; mark: SheetMark | null; selected: boolean }
export interface SheetChart { type: 'col' | 'pie'; title: string; labels: boolean; items: Array<{ label: string; value: number; text: string; pct: number; share: number; color: string }> }
export interface SheetView {
  columns: Array<{ letter: string; width: number }>;
  rows: Array<{ n: number; cells: SheetCell[] }>;
  formula: { ref: string; text: string } | null;
  file: { name: string; saved: boolean } | null;
  notes: string[];
  chart: SheetChart | null;
}

const CHART_COLORS = ['#4c9aff', '#ffb020', '#34d399', '#f472b6', '#9b7bff', '#fb7185', '#22d3ee'];
const letter = (c: number) => String.fromCharCode(65 + c);
/** "B2:B4" → limites (linhas e colunas a partir de 0) */
export function parseRange(r: string): { c1: number; r1: number; c2: number; r2: number } | null {
  const m = r.trim().toUpperCase().match(/^([A-Z])(\d+)(?::([A-Z])(\d+))?$/);
  if (!m) return null;
  const a = { c: m[1].charCodeAt(0) - 65, r: Number(m[2]) - 1 };
  const b = m[3] ? { c: m[3].charCodeAt(0) - 65, r: Number(m[4]) - 1 } : a;
  return { c1: Math.min(a.c, b.c), c2: Math.max(a.c, b.c), r1: Math.min(a.r, b.r), r2: Math.max(a.r, b.r) };
}
const inRange = (ref: string, c: number, r: number) => { const g = parseRange(ref); return !!g && c >= g.c1 && c <= g.c2 && r >= g.r1 && r <= g.r2; };

/** "1250000" e "0,25" são números; "R$ 99,00", "15.03.2026" e "650 reais" são texto, como no Excel. */
const numberOf = (s: string): number | null => (/^\s*[-+]?\d+(,\d+)?\s*$/.test(s) ? Number(s.trim().replace(',', '.')) : null);

type Value = number | string;
const ERR = '#NOME?';

/** Valor de uma célula (calcula a fórmula; devolve o código de erro do Excel quando não dá). */
export function cellValue(data: string[][], c: number, r: number, depth = 0): Value {
  const raw = data[r]?.[c] ?? '';
  if (!raw.startsWith('=')) return numberOf(raw) ?? raw;
  if (depth > 20) return '#REF!';
  try { return new Formula(raw.slice(1), data, depth).run(); }
  catch (e) { return e instanceof SheetError ? e.message : ERR; }
}
class SheetError extends Error {}

class Formula {
  private i = 0;
  private t: string[];
  constructor(src: string, private data: string[][], private depth: number) {
    this.t = src.toUpperCase().match(/\d+(?:,\d+)?|[A-ZÀ-Ú][A-ZÀ-Ú0-9.]*|[-+*/():;]/g) ?? [];
    if (this.t.join('') !== src.toUpperCase().replace(/\s+/g, '')) throw new SheetError(ERR);
  }
  run(): number {
    const v = this.sum();
    if (this.i < this.t.length) throw new SheetError(ERR);
    return Math.round(v * 1e10) / 1e10;
  }
  private sum(): number {
    let v = this.product();
    while (this.t[this.i] === '+' || this.t[this.i] === '-') v = this.t[this.i++] === '+' ? v + this.product() : v - this.product();
    return v;
  }
  private product(): number {
    let v = this.unit();
    while (this.t[this.i] === '*' || this.t[this.i] === '/') {
      const op = this.t[this.i++];
      const b = this.unit();
      if (op === '/' && b === 0) throw new SheetError('#DIV/0!');
      v = op === '*' ? v * b : v / b;
    }
    return v;
  }
  private unit(): number {
    const x = this.t[this.i++];
    if (x === undefined) throw new SheetError(ERR);
    if (x === '-') return -this.unit();
    if (x === '+') return this.unit();
    if (x === '(') { const v = this.sum(); if (this.t[this.i++] !== ')') throw new SheetError(ERR); return v; }
    if (/^\d/.test(x)) return Number(x.replace(',', '.'));
    if (this.t[this.i] === '(') return this.call(x);
    const g = parseRange(x);
    if (!g) throw new SheetError(ERR);
    const v = cellValue(this.data, g.c1, g.r1, this.depth + 1);
    if (v === '') return 0;
    if (typeof v !== 'number') throw new SheetError(v.startsWith('#') ? v : '#VALOR!');
    return v;
  }
  private call(name: string): number {
    this.i++; // (
    const vals: Value[] = [];
    while (this.t[this.i] !== ')') {
      if (this.i >= this.t.length) throw new SheetError(ERR);
      if (this.t[this.i] === ';') { this.i++; continue; }
      const a = this.t[this.i];
      const g = this.t[this.i + 1] === ':' ? parseRange(`${a}:${this.t[this.i + 2]}`) : null;
      if (g) {
        this.i += 3;
        for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) vals.push(cellValue(this.data, c, r, this.depth + 1));
      } else vals.push(this.sum());
    }
    this.i++; // )
    const nums = vals.filter((v): v is number => typeof v === 'number');
    switch (name.normalize('NFD').replace(/[̀-ͯ]/g, '')) {
      case 'SOMA': return nums.reduce((a, b) => a + b, 0);
      case 'MEDIA': if (!nums.length) throw new SheetError('#DIV/0!'); return nums.reduce((a, b) => a + b, 0) / nums.length;
      case 'MAXIMO': return nums.length ? Math.max(...nums) : 0;
      case 'MINIMO': return nums.length ? Math.min(...nums) : 0;
      case 'CONT.VALORES': return vals.filter((v) => v !== '').length;
      case 'CONT.NUM': return nums.length;
      default: throw new SheetError(ERR);
    }
  }
}

function format(v: Value, fmt?: string): string {
  if (typeof v !== 'number') return v;
  if (fmt === 'moeda') { const [i, d] = Math.abs(v).toFixed(2).split('.'); return `${v < 0 ? '-' : ''}R$ ${i.replace(/\B(?=(\d{3})+$)/g, '.')},${d}`; }
  if (fmt === 'pct') return `${String(Math.round(v * 10000) / 100).replace('.', ',')}%`;
  return String(Math.round(v * 100) / 100).replace('.', ',');
}

const EXT: Record<string, string> = { pdf: '.pdf', csv: '.csv' };

/** Transforma os dados da cena em algo pronto para desenhar. */
export function sheetView(s: SheetSpec): SheetView {
  const nCols = Math.min(26, Math.max(s.cols ?? 0, ...s.data.map((r) => r.length)));
  const styleOf = (c: number, r: number) => Object.assign({}, ...Object.entries(s.style ?? {}).filter(([k]) => inRange(k, c, r)).map(([, v]) => v)) as NonNullable<SheetSpec['style']>[string];
  const shown = s.data.map((_, r) => Array.from({ length: nCols }, (_x, c) => { const v = cellValue(s.data, c, r); return { v, text: format(v, styleOf(c, r).fmt) }; }));
  const columns = Array.from({ length: nCols }, (_x, c) => ({ letter: letter(c), width: s.cw?.[letter(c)] ?? Math.min(26, Math.max(8, ...shown.map((r) => r[c].text.length + 2))) }));

  const fCol = s.flt ? s.flt[0].toUpperCase().charCodeAt(0) - 65 : -1;
  const rows = shown.flatMap((cells, r) => {
    if (s.flt && r > 0 && cells[fCol]?.text.trim() !== s.flt[1]) return [];
    return [{
      n: r + 1,
      cells: cells.map(({ v, text }, c): SheetCell => {
        const st = styleOf(c, r);
        const marks = Object.entries(s.hl ?? {}).filter(([k]) => inRange(k, c, r)).map(([, m]) => m);
        const num = typeof v === 'number';
        return {
          ref: `${letter(c)}${r + 1}`,
          // coluna estreita demais para um número: o Excel mostra #####
          text: num && text.length > columns[c].width ? '#'.repeat(Math.max(3, Math.floor(columns[c].width))) : `${text}${r === 0 && text && (s.fon || s.flt) ? ' ▾' : ''}`,
          align: st.al ?? (num ? 'right' : 'left'),
          bold: !!st.b, big: (st.fs ?? 0) > 14, border: !!st.bd,
          mark: marks.includes('ok') ? 'ok' : marks.includes('bad') ? 'bad' : marks.includes('rg') ? 'range' : null,
          selected: marks.includes('sel') || (!!s.sel && inRange(s.sel, c, r)),
        };
      }),
    }];
  });

  const one = s.sel ? parseRange(s.sel) : null;
  const raw = one ? (s.data[one.r1]?.[one.c1] ?? '') : '';
  return {
    columns, rows,
    formula: one && raw ? { ref: `${letter(one.c1)}${one.r1 + 1}`, text: raw } : null,
    file: s.file?.name ? { name: `${s.file.name}${EXT[s.file.fmt ?? ''] ?? '.xlsx'}`, saved: s.file.saved !== false } : null,
    notes: [...(s.flt ? [`Filtro: ${s.flt[1]}`] : []), ...(s.frz === 'row' ? ['1ª linha congelada'] : s.frz === 'col' ? ['1ª coluna congelada'] : [])],
    chart: chartOf(s),
  };
}

function chartOf(s: SheetSpec): SheetChart | null {
  const g = s.chart ? parseRange(s.chart.rg) : null;
  if (!s.chart || !g) return null;
  const items: Array<{ label: string; value: number }> = [];
  for (let r = g.r1; r <= g.r2; r++) {
    const value = cellValue(s.data, g.c2, r);
    if (typeof value === 'number') items.push({ label: s.data[r]?.[g.c1] ?? '', value }); // o cabeçalho é texto e fica de fora
  }
  if (!items.length) return null;
  const max = Math.max(...items.map((i) => i.value), 1);
  const total = items.reduce((a, i) => a + i.value, 0) || 1;
  return {
    type: s.chart.type === 'pie' ? 'pie' : 'col', title: s.chart.title ?? '', labels: !!s.chart.lab,
    items: items.map((i, k) => ({
      ...i, text: format(i.value), pct: Math.max(0, (i.value / max) * 100), share: i.value / total,
      color: s.chart!.type === 'pie' ? CHART_COLORS[k % CHART_COLORS.length] : typeof s.chart!.col === 'number' && s.chart!.col !== k ? '#b8c0d0' : CHART_COLORS[0],
    })),
  };
}

/** Fatias da pizza como caminhos SVG num quadro de 100 × 100. */
export function pieSlices(items: SheetChart['items']): Array<{ d: string; color: string }> {
  let a = -Math.PI / 2;
  return items.map((it) => {
    const end = a + Math.min(it.share, 0.9999) * Math.PI * 2;
    const p = (x: number) => `${(50 + 48 * Math.cos(x)).toFixed(2)} ${(50 + 48 * Math.sin(x)).toFixed(2)}`;
    const d = `M50 50L${p(a)}A48 48 0 ${end - a > Math.PI ? 1 : 0} 1 ${p(end)}Z`;
    a = end;
    return { d, color: it.color };
  });
}
