"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.num = exports.opt = exports.str = exports.recs = exports.arr = exports.isRec = void 0;
exports.steadyShuffle = steadyShuffle;
const isRec = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
exports.isRec = isRec;
const arr = (v) => (Array.isArray(v) ? v : []);
exports.arr = arr;
const recs = (v) => (0, exports.arr)(v).filter(exports.isRec);
exports.recs = recs;
const str = (v) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
exports.str = str;
const opt = (v) => (0, exports.str)(v) || undefined;
exports.opt = opt;
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
exports.num = num;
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
