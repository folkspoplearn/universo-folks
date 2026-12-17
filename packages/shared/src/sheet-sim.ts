import { CHART_COLORS, cellValue, dateSerial, letter, parseRange, sheetView, timeSerial, type SheetSpec, type SheetView } from './sheet';

/**
 * Planilha interativa das aulas e dos simuladores de Excel (widget XL e simulador "excel").
 * Toda a regra mora aqui: as telas (web e app) só desenham o estado e enviam ações.
 */
type Style = NonNullable<SheetSpec['style']>[string];
/** Condição de um passo (campos do conteúdo do cliente). */
export type SheetGoal = Record<string, unknown>;
export interface SheetStep { t: string; h?: string | null; ok: SheetGoal }
export interface SheetTask {
  data: string[][];
  rows: number;
  cols: number;
  tools: string[];
  chips: string[];
  start: string;
  style?: SheetSpec['style'];
  cw?: Record<string, number>;
  /** só leitura: não há o que digitar neste exercício */
  noType: boolean;
  file: { name: string; saved: boolean } | null;
  formats: string[];
  files: string[];
  fileData: Record<string, string[][]>;
  chart: SheetSpec['chart'] | null;
  steps: SheetStep[];
  fb?: string;
  who?: { cast: string; label: string; ask: string; thanks?: string };
}
interface Doc {
  data: string[][];
  style: Record<string, Style>;
  cw: Record<string, number>;
  rh: Record<number, number>;
  fon: boolean;
  flt: [string, string] | null;
  frz: 'row' | 'col' | 'both' | null;
  chart: SheetSpec['chart'] | null;
  tint: number;
}
export interface SheetSim extends Doc {
  sel: string;
  /** modo ⇧ Intervalo: o próximo toque fecha o intervalo */
  range: boolean;
  /** o que está sendo digitado (null = mostrando a célula) */
  draft: string | null;
  /** a última referência do rascunho veio de um toque: outro toque troca */
  tapped: boolean;
  file: { name: string; fmt: string; saved: boolean };
  print: { or: 'retrato' | 'paisagem'; fit: boolean };
  did: string[];
  step: number;
  panel: 'file' | 'print' | 'freeze' | null;
  undo: Doc[];
}
export type SheetAction =
  | { do: 'cell'; ref: string }
  | { do: 'column'; letter: string }
  | { do: 'row'; n: number }
  | { do: 'type'; text: string }
  | { do: 'chip'; text: string }
  | { do: 'commit' }
  | { do: 'cancel' }
  | { do: 'tool'; id: string }
  | { do: 'panel'; id: SheetSim['panel'] }
  | { do: 'filter'; value: string | null }
  | { do: 'freeze'; mode: 'row' | 'col' | 'cell' }
  | { do: 'save'; name: string; fmt: string }
  | { do: 'open'; name: string }
  | { do: 'new' }
  | { do: 'orientation'; value: 'retrato' | 'paisagem' }
  | { do: 'fit' }
  | { do: 'printNow' }
  | { do: 'chartTitle'; text: string }
  | { do: 'chartLabels' }
  | { do: 'chartLegend' }
  | { do: 'chartColor' };

/** Botões da planilha, na ordem em que aparecem (o conteúdo diz quais usar). */
export const SHEET_TOOLS: Record<string, { icon: string; label: string }> = {
  file: { icon: 'Arquivo', label: 'Arquivo: novo, abrir e salvar' },
  undo: { icon: '↶', label: 'Desfazer' },
  rng: { icon: '⇧ Intervalo', label: 'Selecionar um intervalo' },
  del: { icon: '⌫', label: 'Limpar o conteúdo' },
  b: { icon: 'N', label: 'Negrito' },
  i: { icon: 'I', label: 'Itálico' },
  fsu: { icon: 'A+', label: 'Aumentar a letra' },
  fsd: { icon: 'A−', label: 'Diminuir a letra' },
  al: { icon: '⇤', label: 'Alinhar à esquerda' },
  ac: { icon: '≡', label: 'Centralizar' },
  ar: { icon: '⇥', label: 'Alinhar à direita' },
  bd: { icon: '▦', label: 'Bordas' },
  moeda: { icon: 'R$', label: 'Formato de moeda' },
  pct: { icon: '%', label: 'Formato de porcentagem' },
  decu: { icon: ',0+', label: 'Mais casas decimais' },
  decd: { icon: ',0−', label: 'Menos casas decimais' },
  cwa: { icon: '↔ auto', label: 'Ajustar a coluna ao conteúdo' },
  cwu: { icon: '↔+', label: 'Alargar a coluna' },
  cwd: { icon: '↔−', label: 'Estreitar a coluna' },
  rhu: { icon: '↕+', label: 'Aumentar a altura da linha' },
  rhd: { icon: '↕−', label: 'Diminuir a altura da linha' },
  insr: { icon: '+ Linha', label: 'Inserir linha acima' },
  delr: { icon: '− Linha', label: 'Excluir a linha' },
  insc: { icon: '+ Coluna', label: 'Inserir coluna antes' },
  delc: { icon: '− Coluna', label: 'Excluir a coluna' },
  asum: { icon: 'Σ', label: 'AutoSoma' },
  az: { icon: 'A→Z', label: 'Classificar do menor para o maior' },
  za: { icon: 'Z→A', label: 'Classificar do maior para o menor' },
  flt: { icon: '▾ Filtro', label: 'Ligar ou desligar o filtro' },
  frz: { icon: '❄ Congelar', label: 'Congelar painéis' },
  print: { icon: '🖨 Imprimir', label: 'Imprimir' },
  chart: { icon: '📊 Colunas', label: 'Inserir gráfico de colunas' },
  pie: { icon: '◔ Pizza', label: 'Inserir gráfico de pizza' },
};

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const token = (s: string) => plain(s).replace(/[^a-z0-9]/g, '');
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const grid = (data: unknown, rows: number, cols: number): string[][] => {
  const src = Array.isArray(data) ? data : [];
  return Array.from({ length: Math.max(rows, src.length) }, (_x, r) => {
    const row = Array.isArray(src[r]) ? (src[r] as unknown[]) : [];
    return Array.from({ length: Math.max(cols, row.length) }, (_y, c) => (row[c] === null || row[c] === undefined ? '' : String(row[c])));
  });
};

/** Lê o exercício do conteúdo; null se não houver planilha nem passos. */
export function sheetTaskOf(raw: Record<string, unknown>): SheetTask | null {
  const steps = (Array.isArray(raw.steps) ? raw.steps : []).map(rec).filter((s) => typeof s.t === 'string').map((s) => ({ t: s.t as string, h: typeof s.h === 'string' ? s.h : null, ok: rec(s.ok) }));
  if (!steps.length || !Array.isArray(raw.data)) return null;
  const src = raw.data as unknown[][];
  const cols = Math.min(26, Math.max(Number(raw.cols) || 0, ...src.map((r) => (Array.isArray(r) ? r.length : 0))));
  const rows = Math.min(60, Math.max(Number(raw.rows) || 0, src.length));
  const tools = strs(raw.tools);
  const f = raw.file;
  const fileName = typeof f === 'string' ? f : typeof rec(f).name === 'string' ? (rec(f).name as string) : 'Pasta1';
  const who = typeof raw.who === 'string' ? raw.who : typeof raw.requestedBy === 'string' ? raw.requestedBy : null;
  return {
    data: grid(src, rows, cols), rows, cols, tools, chips: strs(raw.chips),
    start: typeof raw.start === 'string' ? raw.start : '',
    style: rec(raw.style) as SheetSpec['style'], cw: rec(raw.cw) as Record<string, number>,
    noType: raw.noType === true,
    file: f || tools.includes('file') ? { name: fileName, saved: rec(f).saved === true } : null,
    formats: strs(raw.formats).length ? strs(raw.formats) : ['xlsx'],
    files: strs(raw.files),
    fileData: Object.fromEntries(Object.entries(rec(raw.fileData)).filter(([, d]) => Array.isArray(d)).map(([k, d]) => [k, grid(d, rows, cols)])),
    chart: raw.chart ? (rec(raw.chart) as unknown as SheetSpec['chart']) : null,
    steps, fb: typeof raw.fb === 'string' ? raw.fb : undefined,
    ...(who && typeof raw.ask === 'string' ? { who: { cast: who, label: typeof raw.whoN === 'string' ? raw.whoN : '', ask: raw.ask, ...(typeof raw.thanks === 'string' ? { thanks: raw.thanks } : {}) } } : {}),
  };
}

const at = (ref: string) => { const g = parseRange(ref); return g ? { c: g.c1, r: g.r1 } : null; };
const refOf = (c: number, r: number) => `${letter(c)}${r + 1}`;
const cellsOf = (range: string): string[] => {
  const g = parseRange(range);
  if (!g) return [];
  const out: string[] = [];
  for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) out.push(refOf(c, r));
  return out;
};
const rawOf = (s: Doc, ref: string) => { const p = at(ref); return p ? (s.data[p.r]?.[p.c] ?? '') : ''; };
const valueOf = (s: Doc, ref: string) => { const p = at(ref); return p ? cellValue(s.data, p.c, p.r) : ''; };

export function startSheet(t: SheetTask): SheetSim {
  const style: Record<string, Style> = {};
  for (const [range, st] of Object.entries(t.style ?? {})) for (const ref of cellsOf(range)) style[ref] = { ...style[ref], ...st };
  const { col: _destaque, ...chart } = t.chart ?? { type: '', rg: '' }; // aqui "col" é a cor inicial, não uma coluna em destaque
  const s: SheetSim = {
    data: t.data.map((r) => [...r]), style, cw: { ...t.cw }, rh: {}, fon: false, flt: null, frz: null,
    chart: t.chart ? (chart as SheetSpec['chart']) : null, tint: 0,
    sel: t.start, range: false, draft: null, tapped: false,
    file: { name: t.file?.name ?? 'Pasta1', fmt: 'xlsx', saved: t.file?.saved ?? true },
    print: { or: 'retrato', fit: false }, did: [], step: 0, panel: null, undo: [],
  };
  // larguras de partida fixas: digitar não pode "ajustar" a coluna sozinho
  sheetView({ data: s.data, style, cw: s.cw, cols: t.cols }).columns.forEach((c) => { s.cw[c.letter] ??= c.width; });
  return s;
}

const doc = (s: SheetSim): Doc => ({ data: s.data, style: s.style, cw: s.cw, rh: s.rh, fon: s.fon, flt: s.flt, frz: s.frz, chart: s.chart, tint: s.tint });
/** aplica uma mudança na planilha, guardando o estado anterior para o Desfazer */
const change = (s: SheetSim, patch: Partial<SheetSim>): SheetSim => ({ ...s, ...patch, file: patch.file ?? { ...s.file, saved: false }, undo: [...s.undo.slice(-30), doc(s)] });
const write = (s: SheetSim, values: Record<string, string>): string[][] => s.data.map((row, r) => row.map((v, c) => values[refOf(c, r)] ?? v));
const styled = (s: SheetSim, patch: (st: Style) => Partial<Style>): Record<string, Style> => {
  const out = { ...s.style };
  for (const ref of cellsOf(s.sel)) out[ref] = { ...out[ref], ...patch(out[ref] ?? {}) };
  return out;
};

/** Como no Excel, formatar ou digitar um número largo alarga a coluna (só os ##### que já vieram prontos ficam). */
function widen(s: SheetSim, refs: string[]): SheetSim {
  const full = sheetView({ data: s.data, style: s.style, cw: Object.fromEntries(Object.keys(s.cw).map((k) => [k, 99])) });
  const cw = { ...s.cw };
  for (const ref of refs) {
    const p = at(ref)!;
    const text = full.rows[p.r]?.cells[p.c]?.text ?? '';
    if (typeof valueOf(s, ref) === 'number' && text.length > cw[letter(p.c)]) cw[letter(p.c)] = text.length + 1;
  }
  return { ...s, cw };
}

function commit(s: SheetSim): SheetSim {
  if (s.draft === null) return s;
  const p = at(s.sel);
  let text = s.draft;
  if (text.trim().startsWith('=')) {
    text = text.trim();
    const open = (text.match(/\(/g) ?? []).length - (text.match(/\)/g) ?? []).length;
    if (open > 0) text += ')'.repeat(open); // o Excel também fecha o parêntese esquecido
  }
  const clean = { ...s, draft: null, tapped: false };
  if (!p || text === rawOf(s, s.sel)) return clean;
  return widen(change(clean, { data: write(s, { [refOf(p.c, p.r)]: text }) }), [refOf(p.c, p.r)]);
}

/** Referências da fórmula acompanham a linha (ou coluna) inserida ou excluída. */
function shift(raw: string, axis: 'row' | 'col', i: number, by: 1 | -1): string {
  if (!raw.startsWith('=')) return raw;
  return raw.replace(/([A-Za-z])(\d+)(?::([A-Za-z])(\d+))?(?![\w(])/g, (whole) => {
    const g = parseRange(whole);
    if (!g) return whole;
    const range = whole.includes(':');
    let [a, b] = axis === 'row' ? [g.r1, g.r2] : [g.c1, g.c2];
    if (by === 1) { if (a >= i) a++; if (b >= i) b++; }
    else {
      if (a === i && b === i) return '#REF!';
      if (a > i) a--;
      if (b >= i) b--;
    }
    const from = axis === 'row' ? refOf(g.c1, a) : refOf(a, g.r1);
    return range ? `${from}:${axis === 'row' ? refOf(g.c2, b) : refOf(b, g.r2)}` : from;
  });
}
function resize(s: SheetSim, axis: 'row' | 'col', by: 1 | -1): SheetSim {
  const p = at(s.sel);
  if (!p) return s;
  const i = axis === 'row' ? p.r : p.c;
  const width = s.data[0]?.length ?? 0;
  if (by === -1 && (axis === 'row' ? s.data.length : width) <= 1) return s;
  if (by === 1 && axis === 'col' && width >= 26) return s;
  let data = s.data.map((row) => row.map((v) => shift(v, axis, i, by)));
  if (axis === 'row') data = by === 1 ? [...data.slice(0, i), Array.from({ length: width }, () => ''), ...data.slice(i)] : data.filter((_x, r) => r !== i);
  else data = data.map((row) => (by === 1 ? [...row.slice(0, i), '', ...row.slice(i)] : row.filter((_x, c) => c !== i)));
  const move = (k: number) => (by === 1 ? (k >= i ? k + 1 : k) : k === i ? -1 : k > i ? k - 1 : k);
  const style: Record<string, Style> = {};
  for (const [ref, st] of Object.entries(s.style)) {
    const q = at(ref)!;
    const [c, r] = axis === 'row' ? [q.c, move(q.r)] : [move(q.c), q.r];
    if (c >= 0 && r >= 0) style[refOf(c, r)] = st;
  }
  const keys = <T,>(o: Record<string, T>, toI: (k: string) => number, toK: (k: number) => string) => Object.fromEntries(Object.entries(o).map(([k, v]) => [move(toI(k)), v] as const).filter(([k]) => k >= 0).map(([k, v]) => [toK(k), v]));
  const cw = axis === 'col' ? keys(s.cw, (k) => k.charCodeAt(0) - 65, letter) : s.cw;
  const rh = axis === 'row' ? keys(s.rh as Record<string, number>, (k) => Number(k) - 1, (k) => String(k + 1)) : s.rh;
  if (axis === 'col' && by === 1) cw[letter(i)] = 10;
  return change(s, { data, style, cw, rh, sel: refOf(p.c, p.r), range: false });
}

/** Linhas de dados (sem o cabeçalho) até a primeira linha vazia. */
function body(s: Doc): { from: number; to: number } {
  let to = 1;
  while (to < s.data.length && s.data[to].some((v) => v !== '')) to++;
  return { from: 1, to };
}
const compare = (a: unknown, b: unknown) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'pt-BR', { sensitivity: 'base' }));
function sort(s: SheetSim, dir: 1 | -1): SheetSim {
  const p = at(s.sel);
  if (!p) return s;
  const { from, to } = body(s);
  const rows = s.data.slice(from, to).map((row, k) => ({ row, v: cellValue(s.data, p.c, from + k) }));
  rows.sort((a, b) => dir * compare(a.v, b.v));
  return change(s, { data: [...s.data.slice(0, from), ...rows.map((x) => x.row), ...s.data.slice(to)] });
}

/** AutoSoma: sugere o bloco de números logo acima (ou à esquerda), pulando linhas vazias. */
function autoSum(s: SheetSim): SheetSim {
  const p = at(s.sel);
  if (!p) return s;
  const num = (c: number, r: number) => typeof cellValue(s.data, c, r) === 'number';
  let end = p.r - 1;
  while (end >= 0 && s.data[end][p.c] === '') end--;
  let top = end;
  while (top > 0 && num(p.c, top - 1)) top--;
  if (end >= 0 && num(p.c, end)) return { ...s, draft: `=SOMA(${refOf(p.c, top)}:${refOf(p.c, end)})`, tapped: false };
  let left = p.c;
  while (left > 0 && num(left - 1, p.r)) left--;
  return { ...s, draft: left < p.c ? `=SOMA(${refOf(left, p.r)}:${refOf(p.c - 1, p.r)})` : '=SOMA(', tapped: false };
}

function insertChart(s: SheetSim, type: 'col' | 'pie'): SheetSim {
  const g = parseRange(s.sel);
  const { to } = body(s);
  const rg = g && (g.c2 > g.c1 || g.r2 > g.r1) ? s.sel : `A1:${refOf(1, to - 1)}`;
  const same = s.chart ?? { title: '', lab: false, leg: true };
  return change(s, { chart: { ...same, type, rg, tint: CHART_COLORS[s.tint] } });
}

function tool(s: SheetSim, id: string): SheetSim {
  const p = at(s.sel);
  const all = (test: (st: Style) => boolean) => cellsOf(s.sel).every((r) => test(s.style[r] ?? {}));
  const col = p ? letter(p.c) : '';
  switch (id) {
    case 'undo': { const last = s.undo[s.undo.length - 1]; return last ? { ...s, ...last, draft: null, undo: s.undo.slice(0, -1) } : { ...s, draft: null }; }
    case 'rng': return { ...s, range: !s.range };
    case 'file': return { ...s, panel: s.panel === 'file' ? null : 'file' };
    case 'print': return { ...s, panel: 'print', did: [...s.did, 'printopen'] };
    case 'frz': return s.frz ? { ...s, frz: null } : { ...s, panel: s.panel === 'freeze' ? null : 'freeze' };
    case 'flt': return s.fon ? { ...s, fon: false, flt: null, did: [...s.did, 'fv'] } : { ...s, fon: true };
    case 'chart': return insertChart(s, 'col');
    case 'pie': return insertChart(s, 'pie');
  }
  if (!p) return s; // os outros agem na seleção
  switch (id) {
    case 'del': return change({ ...s, draft: null }, { data: write(s, Object.fromEntries(cellsOf(s.sel).map((r) => [r, '']))) });
    case 'b': { const on = !all((x) => !!x.b); return change(s, { style: styled(s, () => ({ b: on })) }); }
    case 'i': { const on = !all((x) => !!x.i); return change(s, { style: styled(s, () => ({ i: on })) }); }
    case 'bd': { const on = !all((x) => !!x.bd); return change(s, { style: styled(s, () => ({ bd: on })) }); }
    case 'al': return change(s, { style: styled(s, () => ({ al: 'left' })) });
    case 'ac': return change(s, { style: styled(s, () => ({ al: 'center' })) });
    case 'ar': return change(s, { style: styled(s, () => ({ al: 'right' })) });
    case 'fsu': return change(s, { style: styled(s, (x) => ({ fs: Math.min(24, (x.fs ?? 11) < 14 ? 14 : (x.fs ?? 11) + 2) })) });
    case 'fsd': return change(s, { style: styled(s, (x) => ({ fs: Math.max(9, (x.fs ?? 11) - 2) })) });
    case 'moeda':
    case 'pct': { const on = !all((x) => x.fmt === id); return widen(change(s, { style: styled(s, () => ({ fmt: on ? id : undefined, dec: undefined })) }), cellsOf(s.sel)); }
    case 'decu':
    case 'decd': {
      const now = s.style[refOf(p.c, p.r)]?.dec ?? (rawOf(s, refOf(p.c, p.r)).split(',')[1]?.length ?? 0);
      return widen(change(s, { style: styled(s, () => ({ dec: Math.max(0, Math.min(8, now + (id === 'decu' ? 1 : -1))) })) }), cellsOf(s.sel));
    }
    case 'cwa': {
      const longest = Math.max(...sheetView({ data: s.data, style: s.style, cw: { [col]: 99 } }).rows.map((r) => r.cells[p.c].text.length));
      return change(s, { cw: { ...s.cw, [col]: Math.min(40, Math.max(4, longest + 2)) } });
    }
    case 'cwu': return change(s, { cw: { ...s.cw, [col]: Math.min(40, s.cw[col] + 2) } });
    case 'cwd': return change(s, { cw: { ...s.cw, [col]: Math.max(2, s.cw[col] - 2) } });
    case 'rhu': return change(s, { rh: { ...s.rh, [p.r + 1]: Math.min(3, (s.rh[p.r + 1] ?? 1) + 0.5) } });
    case 'rhd': return change(s, { rh: { ...s.rh, [p.r + 1]: Math.max(1, (s.rh[p.r + 1] ?? 1) - 0.5) } });
    case 'insr': return resize(s, 'row', 1);
    case 'delr': return resize(s, 'row', -1);
    case 'insc': return resize(s, 'col', 1);
    case 'delc': return resize(s, 'col', -1);
    case 'asum': return autoSum(s);
    case 'az': return sort(s, 1);
    case 'za': return sort(s, -1);
    default: return s;
  }
}

function tapCell(s: SheetSim, ref: string): SheetSim {
  // montando uma fórmula: o toque entra na conta em vez de mudar a seleção
  if (s.draft?.trim().startsWith('=')) {
    if (/[=+\-*/(;:]\s*$/.test(s.draft)) return { ...s, draft: s.draft + ref, tapped: true };
    if (s.tapped) return { ...s, draft: s.draft.replace(/[A-Za-z]\d+$/, ref) };
  }
  const c = commit(s);
  const a = at(c.sel);
  const b = at(ref)!;
  if (c.range && a) {
    const g = parseRange(c.sel)!;
    const [x1, x2, y1, y2] = [Math.min(g.c1, b.c), Math.max(g.c1, b.c), Math.min(g.r1, b.r), Math.max(g.r1, b.r)];
    return { ...c, sel: `${refOf(x1, y1)}:${refOf(x2, y2)}`, range: false };
  }
  return { ...c, sel: ref };
}

function run(t: SheetTask, s: SheetSim, a: SheetAction): SheetSim {
  switch (a.do) {
    case 'cell': return tapCell(s, a.ref);
    case 'column': return { ...commit(s), sel: `${a.letter}1:${a.letter}${s.data.length}`, range: false };
    case 'row': return { ...commit(s), sel: `A${a.n}:${letter(s.data[0].length - 1)}${a.n}`, range: false };
    case 'type': return t.noType || !s.sel ? s : { ...s, draft: a.text, tapped: false };
    case 'chip': return t.noType || !s.sel ? s : { ...s, draft: (s.draft ?? '') + a.text, tapped: false };
    case 'commit': return commit(s);
    case 'cancel': return { ...s, draft: null, tapped: false };
    case 'tool': return tool(a.id === 'undo' || a.id === 'del' || a.id === 'asum' ? s : commit(s), a.id);
    case 'panel': return { ...s, panel: a.id };
    case 'filter': { const p = at(s.sel); return a.value === null ? { ...s, flt: null, did: [...s.did, 'fv'] } : p ? { ...s, flt: [letter(p.c), a.value], did: [...s.did, 'fv'] } : s; }
    case 'freeze': {
      const p = at(s.sel);
      const frz = a.mode !== 'cell' ? a.mode : p && p.r > 0 && p.c > 0 ? 'both' : p && p.r > 0 ? 'row' : p && p.c > 0 ? 'col' : null;
      return { ...s, frz, panel: null };
    }
    case 'save': return a.name.trim() ? { ...commit(s), file: { name: a.name.trim().replace(/\.(xlsx|pdf|csv)$/i, ''), fmt: a.fmt, saved: true }, did: [...s.did, 'save'], panel: null } : s;
    case 'open': {
      const data = t.fileData[a.name] ?? grid([], t.rows, t.cols);
      return { ...s, data, style: {}, flt: null, fon: false, chart: null, sel: 'A1', draft: null, undo: [], file: { name: a.name, fmt: 'xlsx', saved: true }, did: [...s.did, `open:${a.name}`], panel: null };
    }
    case 'new': return { ...s, data: grid([], t.rows, t.cols), style: {}, flt: null, fon: false, chart: null, sel: 'A1', draft: null, undo: [], file: { name: 'Pasta2', fmt: 'xlsx', saved: false }, did: [...s.did, 'new'], panel: null };
    case 'orientation': return { ...s, print: { ...s.print, or: a.value } };
    case 'fit': return { ...s, print: { ...s.print, fit: !s.print.fit } };
    case 'printNow': return { ...s, did: [...s.did, 'printed'], panel: null };
    case 'chartTitle': return s.chart ? change(s, { chart: { ...s.chart, title: a.text.trim() } }) : s;
    case 'chartLabels': return s.chart ? change(s, { chart: { ...s.chart, lab: !s.chart.lab } }) : s;
    case 'chartLegend': return s.chart ? change(s, { chart: { ...s.chart, leg: !s.chart.leg } }) : s;
    case 'chartColor': { const tint = (s.tint + 1) % CHART_COLORS.length; return s.chart ? change(s, { tint, chart: { ...s.chart, tint: CHART_COLORS[tint] } }) : s; }
  }
}

const everyCell = (map: unknown, test: (ref: string, want: unknown) => boolean) => Object.entries(rec(map)).every(([range, want]) => cellsOf(range).every((ref) => test(ref, want)));

/** Cada condição do conteúdo, por campo. Campo desconhecido não trava o exercício. */
const GOALS: Record<string, (s: SheetSim, want: unknown) => boolean> = {
  sel: (s, w) => (Array.isArray(w) ? w : [w]).some((x) => { const a = parseRange(String(x)); const b = parseRange(s.sel); return !!a && !!b && a.c1 === b.c1 && a.c2 === b.c2 && a.r1 === b.r1 && a.r2 === b.r2; }),
  txt: (s, w) => everyCell(w, (ref, v) => rawOf(s, ref).trim().toLocaleLowerCase('pt-BR') === String(v).trim().toLocaleLowerCase('pt-BR')),
  res: (s, w) => everyCell(w, (ref, v) => { const x = valueOf(s, ref); return typeof v === 'number' ? typeof x === 'number' && Math.abs(x - v) < 0.005 : String(x) === String(v); }),
  fx: (s, w) => Object.entries(rec(w)).every(([ref, parts]) => { const f = plain(rawOf(s, ref)).replace(/\s|\$/g, ''); return f.startsWith('=') && strs(parts).every((x) => f.includes(plain(x))); }),
  type: (s, w) => everyCell(w, (ref, v) => { const r = rawOf(s, ref); const d = dateSerial(r) !== null; const h = timeSerial(r) !== null; return v === 'data' ? d : v === 'hora' ? h : typeof valueOf(s, ref) === 'number' && !d && !h; }),
  empty: (s, w) => strs(w).every((ref) => cellsOf(ref).every((r) => rawOf(s, r) === '')),
  st: (s, w) => everyCell(w, (ref, want) => Object.entries(rec(want)).every(([k, v]) => ((s.style[ref] ?? {})[k] ?? false) === v)),
  fmt: (s, w) => everyCell(w, (ref, v) => s.style[ref]?.fmt === v),
  dec: (s, w) => everyCell(w, (ref, v) => s.style[ref]?.dec === v),
  fsmin: (s, w) => everyCell(w, (ref, v) => (s.style[ref]?.fs ?? 11) >= Number(v)),
  cw: (s, w) => Object.entries(rec(w)).every(([c, v]) => (s.cw[c] ?? 0) >= Number(v)),
  rh: (s, w) => Object.entries(rec(w)).every(([r, v]) => (s.rh[Number(r)] ?? 1) >= Number(v)),
  sorted: (s, w) => {
    const [c, dir, from, to] = Array.isArray(w) ? w : [];
    const vals = Array.from({ length: Number(to) - Number(from) + 1 }, (_x, k) => valueOf(s, `${c}${Number(from) + k}`));
    return vals.every((v, k) => v !== '' && (k === 0 || (dir === 'desc' ? -1 : 1) * compare(v, vals[k - 1]) >= 0));
  },
  fon: (s, w) => s.fon === w,
  flt: (s, w) => (w === null ? s.flt === null : Array.isArray(w) && s.flt?.[0] === w[0] && s.flt?.[1] === w[1]),
  frz: (s, w) => s.frz === w,
  did: (s, w) => s.did.includes(String(w)),
  fname: (s, w) => strs(w).every((x) => token(s.file.name).includes(token(x))),
  ffmt: (s, w) => s.file.fmt === w,
  saved: (s, w) => (s.file.saved && s.did.includes('save')) === w,
  fopen: (s, w) => s.did.includes(`open:${w}`),
  fnew: (s) => s.did.includes('new'),
  print: (s, w) => Object.entries(rec(w)).every(([k, v]) => (s.print as Record<string, unknown>)[k] === v),
  printed: (s) => s.did.includes('printed'),
  chart: (s, w) => s.chart?.type === w,
  crange: (s, w) => GOALS.sel({ ...s, sel: s.chart?.rg ?? '' }, w),
  ctitle: (s, w) => !!s.chart?.title && token(s.chart.title).includes(token(String(w))),
  clab: (s, w) => !!s.chart && !!s.chart.lab === w,
  cleg: (s, w) => !!s.chart && !!s.chart.leg === w,
  ccol: (s) => !!s.chart && s.tint !== 0,
};
export const SHEET_GOALS = Object.keys(GOALS);
export const stepDone = (s: SheetSim, goal: SheetGoal) => Object.entries(goal).every(([k, want]) => (GOALS[k] ? GOALS[k](s, want) : true));

/** Aplica a ação e avança os passos que ficaram prontos. */
export function sheetAct(t: SheetTask, s: SheetSim, a: SheetAction): SheetSim {
  const next = run(t, s, a);
  if (next.draft !== null) return next; // ainda digitando: só confere ao confirmar
  let step = next.step;
  while (step < t.steps.length && stepDone(next, t.steps[step].ok)) step++;
  if (step === next.step) return next;
  // ação única ("abriu a impressão", "salvou") vale para o passo em que foi feita
  return { ...next, step, did: next.did.filter((d) => d !== 'save' && d !== 'fv') };
}
export const sheetFinished = (t: SheetTask, s: SheetSim) => s.step >= t.steps.length;

/** O que desenhar: a planilha com a seleção e, se houver, gráfico e arquivo. */
export function simView(t: SheetTask, s: SheetSim): SheetView {
  return sheetView({
    data: s.data, style: s.style, cw: s.cw, sel: s.sel || undefined, flt: s.flt ?? undefined, fon: s.fon, frz: s.frz ?? undefined,
    ...(t.file ? { file: s.file } : {}), ...(s.chart ? { chart: s.chart } : {}),
  });
}
/** Texto da barra de fórmulas. */
export const barText = (s: SheetSim) => s.draft ?? (s.sel ? rawOf(s, refOf(at(s.sel)?.c ?? 0, at(s.sel)?.r ?? 0)) : '');
/** Valores para o painel do filtro, da coluna selecionada. */
export function filterValues(s: SheetSim): { column: string; values: string[] } | null {
  const p = at(s.sel);
  if (!s.fon || !p) return null;
  const rows = sheetView({ data: s.data, style: s.style, cw: { [letter(p.c)]: 99 } }).rows.slice(1);
  return { column: s.data[0]?.[p.c] || `Coluna ${letter(p.c)}`, values: [...new Set(rows.map((r) => r.cells[p.c].text.trim()).filter(Boolean))] };
}
/** Como a página sai: em retrato cabem 4 colunas; em paisagem, 6. */
export function printPreview(s: SheetSim): { pages: number; text: string } {
  const used = Math.max(1, ...s.data.map((r) => r.reduce((m, v, c) => (v !== '' ? c + 1 : m), 0)));
  const pages = s.print.fit ? 1 : Math.ceil(used / (s.print.or === 'paisagem' ? 6 : 4));
  return { pages, text: pages === 1 ? 'A tabela cabe inteira em 1 página.' : `A tabela corta: sai em ${pages} páginas.` };
}
