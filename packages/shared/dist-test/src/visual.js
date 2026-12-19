"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.htmlToText = void 0;
exports.parseVisual = parseVisual;
const board_1 = require("./board");
const html_text_1 = require("./html-text");
Object.defineProperty(exports, "htmlToText", { enumerable: true, get: function () { return html_text_1.htmlToText; } });
const svg_defs_1 = require("./svg-defs");
const PROTOTYPE = /class="(?:k(?:vis|qv|grp|gps|robo|addv|mil|seq|cash|price|bars|leg|nest|name|eq|lista)\b)/;
function parseVisual(v) {
    if (!v)
        return null;
    const parsed = parseVisualBody(v);
    const speaker = Array.isArray(v.speaker) ? v.speaker.filter((k) => typeof k === 'string' && k.length > 0) : [];
    return parsed && speaker.length ? { ...parsed, speaker } : parsed;
}
function parseVisualBody(v) {
    // Escola: o visual vem montado com as classes do protótipo (grade do robô, conta com figuras, cartaz...), às vezes marcado como SVG
    const source = v.svg || v.html || '';
    if (/^\s*<(?!svg\b)/.test(source) && PROTOTYPE.test(source)) {
        const board = (0, board_1.boardOf)(source);
        return board && { kind: 'board', board };
    }
    if (v.kind === 'SVG' && v.svg)
        return { kind: 'svg', svg: (0, svg_defs_1.withDefs)(v.svg) };
    if ((v.kind === 'IMAGE' || v.kind === 'URL') && v.url)
        return { kind: 'image', url: v.url };
    const html = v.html ?? '';
    if (!html)
        return null;
    if (/class="gapln"/.test(html)) {
        const inner = html.replace(/^[\s\S]*?<div class="gapln">/, '').replace(/<\/div>\s*$/, '');
        const parts = [];
        for (const [k, seg] of inner.split(/<b class="gapb">[\s\S]*?<\/b>/).entries()) {
            if (k > 0)
                parts.push({ blank: true });
            const t = (0, html_text_1.htmlToText)(seg);
            if (t)
                parts.push({ text: t });
        }
        return { kind: 'gap', parts };
    }
    if (/class="dlgq"/.test(html)) {
        const ctx = html.match(/<div class="dlgctx">([\s\S]*?)<\/div>/);
        const lines = [...html.matchAll(/<div class="dlgb (them|me)">([\s\S]*?)<\/div>/g)].map((m) => ({ who: m[1], text: (0, html_text_1.htmlToText)(m[2]) }));
        return { kind: 'dialog', context: ctx ? (0, html_text_1.htmlToText)(ctx[1]) : undefined, lines };
    }
    const text = (0, html_text_1.htmlToText)(html);
    return text ? { kind: 'text', text } : null;
}
