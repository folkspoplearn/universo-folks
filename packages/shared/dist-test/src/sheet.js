"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.letter = exports.CHART_COLORS = void 0;
exports.parseRange = parseRange;
exports.dateSerial = dateSerial;
exports.timeSerial = timeSerial;
exports.cellValue = cellValue;
exports.sheetView = sheetView;
exports.pieSlices = pieSlices;
exports.CHART_COLORS = ['#4c9aff', '#ffb020', '#34d399', '#f472b6', '#9b7bff', '#fb7185', '#22d3ee'];
const letter = (c) => String.fromCharCode(65 + c);
exports.letter = letter;
/** "B2:B4" → limites (linhas e colunas a partir de 0) */
function parseRange(r) {
    const m = r.trim().toUpperCase().match(/^([A-Z])(\d+)(?::([A-Z])(\d+))?$/);
    if (!m)
        return null;
    const a = { c: m[1].charCodeAt(0) - 65, r: Number(m[2]) - 1 };
    const b = m[3] ? { c: m[3].charCodeAt(0) - 65, r: Number(m[4]) - 1 } : a;
    return { c1: Math.min(a.c, b.c), c2: Math.max(a.c, b.c), r1: Math.min(a.r, b.r), r2: Math.max(a.r, b.r) };
}
const inRange = (ref, c, r) => { const g = parseRange(ref); return !!g && c >= g.c1 && c <= g.c2 && r >= g.r1 && r <= g.r2; };
/** "1250000" e "0,25" são números; "R$ 99,00", "15.03.2026", "650 reais" e " 120" (espaço antes) são texto, como nas aulas. */
const numberOf = (s) => (/^[-+]?\d+(,\d+)?\s*$/.test(s) ? Number(s.trim().replace(',', '.')) : null);
/** "05/03/2025" vira o número de série do Excel (a data soma dias, como lá); data impossível é texto. */
function dateSerial(s) {
    const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m)
        return null;
    const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const t = new Date(Date.UTC(y, mo - 1, d));
    return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? t.getTime() / 86400000 + 25569 : null;
}
/** "09:30" vira fração do dia. */
function timeSerial(s) {
    const m = s.trim().match(/^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?$/);
    return m && Number(m[1]) < 24 ? (Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3] ?? 0)) / 86400 : null;
}
const ERR = '#NOME?';
/** Valor de uma célula (calcula a fórmula; devolve o código de erro do Excel quando não dá). */
function cellValue(data, c, r, depth = 0) {
    const raw = data[r]?.[c] ?? '';
    if (!raw.startsWith('='))
        return numberOf(raw) ?? dateSerial(raw) ?? timeSerial(raw) ?? raw;
    if (depth > 20)
        return '#REF!';
    try {
        return new Formula(raw.slice(1), data, depth).run();
    }
    catch (e) {
        return e instanceof SheetError ? e.message : ERR;
    }
}
class SheetError extends Error {
}
class Formula {
    constructor(source, data, depth) {
        this.data = data;
        this.depth = depth;
        this.i = 0;
        const src = source.replace(/\$/g, '');
        this.t = src.toUpperCase().match(/\d+(?:,\d+)?|[A-ZÀ-Ú][A-ZÀ-Ú0-9.]*|[-+*/():;]/g) ?? [];
        if (this.t.join('') !== src.toUpperCase().replace(/\s+/g, ''))
            throw new SheetError(ERR);
    }
    run() {
        const v = this.sum();
        if (this.i < this.t.length)
            throw new SheetError(ERR);
        return Math.round(v * 1e10) / 1e10;
    }
    sum() {
        let v = this.product();
        while (this.t[this.i] === '+' || this.t[this.i] === '-')
            v = this.t[this.i++] === '+' ? v + this.product() : v - this.product();
        return v;
    }
    product() {
        let v = this.unit();
        while (this.t[this.i] === '*' || this.t[this.i] === '/') {
            const op = this.t[this.i++];
            const b = this.unit();
            if (op === '/' && b === 0)
                throw new SheetError('#DIV/0!');
            v = op === '*' ? v * b : v / b;
        }
        return v;
    }
    unit() {
        const x = this.t[this.i++];
        if (x === undefined)
            throw new SheetError(ERR);
        if (x === '-')
            return -this.unit();
        if (x === '+')
            return this.unit();
        if (x === '(') {
            const v = this.sum();
            if (this.t[this.i++] !== ')')
                throw new SheetError(ERR);
            return v;
        }
        if (/^\d/.test(x))
            return Number(x.replace(',', '.'));
        if (this.t[this.i] === '(')
            return this.call(x);
        const g = parseRange(x);
        if (!g)
            throw new SheetError(ERR);
        const v = cellValue(this.data, g.c1, g.r1, this.depth + 1);
        if (v === '')
            return 0;
        if (typeof v !== 'number')
            throw new SheetError(v.startsWith('#') ? v : '#VALOR!');
        return v;
    }
    call(name) {
        this.i++; // (
        const vals = [];
        while (this.t[this.i] !== ')') {
            if (this.i >= this.t.length)
                throw new SheetError(ERR);
            if (this.t[this.i] === ';') {
                this.i++;
                continue;
            }
            const a = this.t[this.i];
            const g = this.t[this.i + 1] === ':' ? parseRange(`${a}:${this.t[this.i + 2]}`) : null;
            if (g) {
                this.i += 3;
                for (let r = g.r1; r <= g.r2; r++)
                    for (let c = g.c1; c <= g.c2; c++)
                        vals.push(cellValue(this.data, c, r, this.depth + 1));
            }
            else
                vals.push(this.sum());
        }
        this.i++; // )
        const nums = vals.filter((v) => typeof v === 'number');
        switch (name.normalize('NFD').replace(/[̀-ͯ]/g, '')) {
            case 'SOMA': return nums.reduce((a, b) => a + b, 0);
            case 'MEDIA':
                if (!nums.length)
                    throw new SheetError('#DIV/0!');
                return nums.reduce((a, b) => a + b, 0) / nums.length;
            case 'MAXIMO': return nums.length ? Math.max(...nums) : 0;
            case 'MINIMO': return nums.length ? Math.min(...nums) : 0;
            case 'CONT.VALORES': return vals.filter((v) => v !== '').length;
            case 'CONT.NUM': return nums.length;
            default: throw new SheetError(ERR);
        }
    }
}
const thousands = (n, dec) => { const [i, d] = Math.abs(n).toFixed(dec).split('.'); return `${i.replace(/\B(?=(\d{3})+$)/g, '.')}${d ? `,${d}` : ''}`; };
function format(v, fmt, dec, raw) {
    if (typeof v !== 'number')
        return v;
    if (fmt === 'data' || (raw && fmt !== 'moeda' && fmt !== 'pct' && dateSerial(raw) !== null)) {
        const d = new Date(Math.round((v - 25569) * 86400000));
        return [String(d.getUTCDate()).padStart(2, '0'), String(d.getUTCMonth() + 1).padStart(2, '0'), d.getUTCFullYear()].join('/');
    }
    if (fmt === 'moeda')
        return `${v < 0 ? '-' : ''}R$ ${thousands(v, dec ?? 2)}`;
    if (fmt === 'pct')
        return `${dec !== undefined ? (v * 100).toFixed(dec).replace('.', ',') : String(Math.round(v * 10000) / 100).replace('.', ',')}%`;
    if (dec !== undefined)
        return v.toFixed(dec).replace('.', ',');
    // o que foi digitado aparece como foi digitado; só o resultado de fórmula é arredondado
    if (raw && !raw.startsWith('='))
        return raw.trim();
    return String(Math.round(v * 100) / 100).replace('.', ',');
}
const EXT = { pdf: '.pdf', csv: '.csv' };
/** Transforma os dados da cena em algo pronto para desenhar. */
function sheetView(s) {
    const nCols = Math.min(26, Math.max(s.cols ?? 0, ...s.data.map((r) => r.length)));
    const styleOf = (c, r) => Object.assign({}, ...Object.entries(s.style ?? {}).filter(([k]) => inRange(k, c, r)).map(([, v]) => v));
    const shown = s.data.map((_, r) => Array.from({ length: nCols }, (_x, c) => { const v = cellValue(s.data, c, r); const st = styleOf(c, r); return { v, text: format(v, st.fmt, st.dec, s.data[r][c]) }; }));
    const columns = Array.from({ length: nCols }, (_x, c) => ({ letter: (0, exports.letter)(c), width: s.cw?.[(0, exports.letter)(c)] ?? Math.min(26, Math.max(8, ...shown.map((r) => r[c].text.length + 2))) }));
    const fCol = s.flt ? s.flt[0].toUpperCase().charCodeAt(0) - 65 : -1;
    const rows = shown.flatMap((cells, r) => {
        if (s.flt && r > 0 && cells[fCol]?.text.trim() !== s.flt[1])
            return [];
        return [{
                n: r + 1,
                cells: cells.map(({ v, text }, c) => {
                    const st = styleOf(c, r);
                    const marks = Object.entries(s.hl ?? {}).filter(([k]) => inRange(k, c, r)).map(([, m]) => m);
                    const num = typeof v === 'number';
                    return {
                        ref: `${(0, exports.letter)(c)}${r + 1}`,
                        // coluna estreita demais para um número: o Excel mostra #####
                        text: num && text.length > columns[c].width ? '#'.repeat(Math.max(3, Math.floor(columns[c].width))) : `${text}${r === 0 && text && (s.fon || s.flt) ? ' ▾' : ''}`,
                        align: st.al ?? (num ? 'right' : 'left'),
                        bold: !!st.b, italic: !!st.i, big: (st.fs ?? 0) > 14, border: !!st.bd,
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
        formula: one && raw ? { ref: `${(0, exports.letter)(one.c1)}${one.r1 + 1}`, text: raw } : null,
        file: s.file?.name ? { name: `${s.file.name}${EXT[s.file.fmt ?? ''] ?? '.xlsx'}`, saved: s.file.saved !== false } : null,
        notes: [...(s.flt ? [`Filtro: ${s.flt[1]}`] : []), ...(s.frz === 'row' ? ['1ª linha congelada'] : s.frz === 'col' ? ['1ª coluna congelada'] : s.frz === 'both' ? ['1ª linha e 1ª coluna congeladas'] : [])],
        chart: chartOf(s),
    };
}
function chartOf(s) {
    const g = s.chart ? parseRange(s.chart.rg) : null;
    if (!s.chart || !g)
        return null;
    const items = [];
    for (let r = g.r1; r <= g.r2; r++) {
        const value = cellValue(s.data, g.c2, r);
        if (typeof value === 'number')
            items.push({ label: s.data[r]?.[g.c1] ?? '', value }); // o cabeçalho é texto e fica de fora
    }
    if (!items.length)
        return null;
    const max = Math.max(...items.map((i) => i.value), 1);
    const total = items.reduce((a, i) => a + i.value, 0) || 1;
    return {
        type: s.chart.type === 'pie' ? 'pie' : 'col', title: s.chart.title ?? '', labels: !!s.chart.lab, legend: s.chart.leg ? s.chart.sname || s.data[g.r1]?.[g.c2] || 'Série 1' : null,
        items: items.map((i, k) => ({
            ...i, text: format(i.value), pct: Math.max(0, (i.value / max) * 100), share: i.value / total,
            color: s.chart.type === 'pie' ? exports.CHART_COLORS[k % exports.CHART_COLORS.length] : typeof s.chart.col === 'number' && s.chart.col !== k ? '#b8c0d0' : s.chart.tint ?? exports.CHART_COLORS[0],
        })),
    };
}
/** Fatias da pizza como caminhos SVG num quadro de 100 × 100. */
function pieSlices(items) {
    let a = -Math.PI / 2;
    return items.map((it) => {
        const end = a + Math.min(it.share, 0.9999) * Math.PI * 2;
        const p = (x) => `${(50 + 48 * Math.cos(x)).toFixed(2)} ${(50 + 48 * Math.sin(x)).toFixed(2)}`;
        const d = `M50 50L${p(a)}A48 48 0 ${end - a > Math.PI ? 1 : 0} 1 ${p(end)}Z`;
        a = end;
        return { d, color: it.color };
    });
}
