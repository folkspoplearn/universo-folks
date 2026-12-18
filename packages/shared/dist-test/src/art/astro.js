"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.astroSvg = astroSvg;
const astro_art_1 = require("./astro-art");
/** SVG (texto) do astronauta do protótipo, com a roupa do Hangar (`suit`) e o figurino do tema (`look`). */
function astroSvg(o = {}) {
    return (0, astro_art_1.astroSvgRaw)(o);
}
