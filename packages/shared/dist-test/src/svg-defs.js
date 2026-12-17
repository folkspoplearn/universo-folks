"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SVG_DEFS = void 0;
exports.withDefs = withDefs;
/** Cores e recortes que os desenhos citam por url(#k_...). No protótipo ficam soltos na página. */
exports.SVG_DEFS = {
    k_R: "<radialGradient id=\"k_R\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#ff9d8f\"/><stop offset=\"1\" stop-color=\"#c4261d\"/></radialGradient>",
    k_O: "<radialGradient id=\"k_O\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#ffcf8a\"/><stop offset=\"1\" stop-color=\"#e56a0c\"/></radialGradient>",
    k_Y: "<radialGradient id=\"k_Y\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#fff6ad\"/><stop offset=\"1\" stop-color=\"#f0a400\"/></radialGradient>",
    k_G: "<radialGradient id=\"k_G\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#b6f59a\"/><stop offset=\"1\" stop-color=\"#2b8a39\"/></radialGradient>",
    k_B: "<radialGradient id=\"k_B\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#b4e2ff\"/><stop offset=\"1\" stop-color=\"#1c68cc\"/></radialGradient>",
    k_P: "<radialGradient id=\"k_P\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#dcb3ff\"/><stop offset=\"1\" stop-color=\"#6426b3\"/></radialGradient>",
    k_K: "<radialGradient id=\"k_K\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#ffcbe2\"/><stop offset=\"1\" stop-color=\"#de4c8c\"/></radialGradient>",
    k_N: "<radialGradient id=\"k_N\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#d09a68\"/><stop offset=\"1\" stop-color=\"#653818\"/></radialGradient>",
    k_W: "<radialGradient id=\"k_W\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#c3cede\"/></radialGradient>",
    k_C: "<radialGradient id=\"k_C\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#fff8e6\"/><stop offset=\"1\" stop-color=\"#e3c486\"/></radialGradient>",
    k_D: "<radialGradient id=\"k_D\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#63637a\"/><stop offset=\"1\" stop-color=\"#191924\"/></radialGradient>",
    k_S: "<radialGradient id=\"k_S\" cx=\".34\" cy=\".28\" r=\".85\"><stop offset=\"0\" stop-color=\"#fff0c2\"/><stop offset=\"1\" stop-color=\"#d6a348\"/></radialGradient>",
    k_glow: "<radialGradient id=\"k_glow\"><stop offset=\"0\" stop-color=\"#fff7b0\" stop-opacity=\".95\"/><stop offset=\".5\" stop-color=\"#ffd23d\" stop-opacity=\".45\"/><stop offset=\"1\" stop-color=\"#ffd23d\" stop-opacity=\"0\"/></radialGradient>",
    k_sky: "<linearGradient id=\"k_sky\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#58b6ff\"/><stop offset=\"1\" stop-color=\"#d6f1ff\"/></linearGradient>",
    k_grass: "<linearGradient id=\"k_grass\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#8fdc6a\"/><stop offset=\"1\" stop-color=\"#3f9a44\"/></linearGradient>",
    k_bat: "<linearGradient id=\"k_bat\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#2b3140\"/><stop offset=\".45\" stop-color=\"#6b7689\"/><stop offset=\"1\" stop-color=\"#1e222d\"/></linearGradient>",
    k_cb: "<clipPath id=\"k_cb\"><circle cx=\"50\" cy=\"54\" r=\"32\"/></clipPath>",
};
/**
 * Desenho que se vira sozinho: junta as cores que ele cita e não traz (sem isso a figura sai preta ou
 * invisível), tira a classe do protótipo e fixa a letra sem serifa.
 */
function withDefs(svg) {
    const need = [...new Set([...svg.matchAll(/url\(#([\w-]+)\)/g)].map((m) => m[1]))].filter((id) => exports.SVG_DEFS[id] && !svg.includes(`id="${id}"`));
    return svg.replace(/<svg\b[^>]*>/, (tag) => {
        let open = tag.replace(/\sclass="k\w+"/, '');
        if (svg.includes('<text') && !svg.includes('font-family'))
            open = open.replace('<svg', '<svg font-family="sans-serif"');
        return need.length ? `${open}<defs>${need.map((id) => exports.SVG_DEFS[id]).join('')}</defs>` : open;
    });
}
