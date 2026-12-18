"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.planetName = exports.SERIES = void 0;
exports.planetSerie = planetSerie;
exports.serieName = serieName;
/**
 * Séries da Escola (SERIES do protótipo). A plataforma não guarda a série: a importação da Escola
 * pôs a série no nome do planeta ("Matemática · 3º ano", "Química · 3ª série").
 */
exports.SERIES = [
    ['Anos iniciais', [['1', '1º ano', '6 anos'], ['2', '2º ano', '7 anos'], ['3', '3º ano', '8 anos'], ['4', '4º ano', '9 anos'], ['5', '5º ano', '10 anos']]],
    ['Anos finais', [['6', '6º ano', '11 anos'], ['7', '7º ano', '12 anos'], ['8', '8º ano', '13 anos'], ['9', '9º ano', '14 anos']]],
    ['Ensino médio', [['m1', '1ª série', '15 anos'], ['m2', '2ª série', '16 anos'], ['m3', '3ª série', '17 anos']]],
];
/** Série do planeta pelo nome: "1".."9" (anos) ou "m1".."m3" (médio); "" quando não tem. */
function planetSerie(name) {
    const m = name.match(/·\s*(\d)\s*[ºo°]\s*ano/i);
    if (m)
        return m[1];
    const s = name.match(/·\s*(\d)\s*[ªa]\s*s[ée]rie/i);
    return s ? 'm' + s[1] : '';
}
/** Nome do planeta sem a série ("Matemática · 3º ano" → "Matemática"). */
const planetName = (name) => (planetSerie(name) ? name.replace(/\s*·[^·]*$/, '') : name);
exports.planetName = planetName;
function serieName(id) {
    for (const [, items] of exports.SERIES)
        for (const [k, label] of items)
            if (k === id)
                return label + (id.startsWith('m') ? ' do médio' : '');
    return 'para a escola';
}
