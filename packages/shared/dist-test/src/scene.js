"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.moodOf = void 0;
exports.characterArt = characterArt;
exports.sceneLabel = sceneLabel;
const characters_1 = require("./characters");
/** Humor do cliente pela satisfação (0 a 100). */
const moodOf = (satisfaction) => (satisfaction === undefined ? 'neutral' : satisfaction >= 70 ? 'happy' : satisfaction >= 45 ? 'unsure' : 'upset');
exports.moodOf = moodOf;
/** Desenho do personagem (SVG do cliente), do busto para cima; null se a cena citar alguém sem desenho. */
function characterArt(key, mood = 'neutral') {
    const c = key ? characters_1.CHARACTERS[key] : undefined;
    return c ? c.art[mood].replace('viewBox="0 0 140 215"', 'viewBox="14 0 112 112"') : null;
}
/** "Pedro · coordenador de vendas" (a cena pode trazer o próprio rótulo, ex.: "Ana · ao telefone"). */
function sceneLabel(s) {
    if (s.label)
        return s.label;
    const c = s.who ? characters_1.CHARACTERS[s.who] : undefined;
    return c ? `${c.name} · ${c.role}` : '';
}
