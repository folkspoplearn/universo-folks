"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.speechGuardMs = exports.withoutMarks = exports.NARRATION_LANG = void 0;
exports.speakable = speakable;
exports.speechParts = speechParts;
exports.slideSpeech = slideSpeech;
exports.screenSpeech = screenSpeech;
exports.questionSpeech = questionSpeech;
exports.feedbackSpeech = feedbackSpeech;
exports.narrationFor = narrationFor;
exports.pickVoice = pickVoice;
exports.NARRATION_LANG = 'pt-BR';
/** HTML/markdown leve fora, espaços normalizados (a voz não lê "<b>" nem "**"). */
function speakable(text) {
    return (text ?? '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/_{2,}/g, '…') // lacuna "___" vira uma pausa
        .replace(/[*`#>]+/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}
/** Trecho em inglês no meio do texto: "Vermelho em inglês é [[red]]." (a matriz "[[2, 1], [3, 4]]" não conta). */
const ENGLISH = /\[\[([^[\]]+)\]\]/g;
/** O mesmo texto para mostrar na tela: os colchetes nunca aparecem. */
const withoutMarks = (text) => (text ?? '').replace(ENGLISH, '$1');
exports.withoutMarks = withoutMarks;
/** Falas em sequência, cada uma na voz do seu idioma. */
function speechParts(text) {
    return text.split(ENGLISH)
        .map((t, k) => ({ lang: k % 2 ? 'en-US' : exports.NARRATION_LANG, text: t.replace(/^[\s.,;:!?…]+/, '').trim() })) // a pontuação que sobra do trecho anterior não é lida
        .filter((p) => /[\p{L}\p{N}]/u.test(p.text)); // pontuação solta entre dois trechos não vira fala
}
/** Tela de aula: `say` ou título + texto. */
function slideSpeech(s) {
    if (s.say)
        return speakable(s.say);
    const body = s.text || s.textParts?.join(' ') || '';
    const parts = [s.heading, body].map(speakable).filter(Boolean);
    // título que já é o começo do texto não é lido duas vezes
    if (parts.length === 2 && parts[1].toLowerCase().startsWith(parts[0].toLowerCase()))
        return parts[1];
    return parts.map((p) => (/[.!?…:]$/.test(p) ? p : `${p}.`)).join(' ');
}
const bare = (t) => (0, exports.withoutMarks)(t).toLowerCase().replace(/[.!?…:]+$/, '').trim();
/**
 * Fala de uma parte da tela de aula: primeiro a explicação (título + parte do texto), depois a pergunta da
 * atividade. Frase da explicação que a pergunta já repete não é lida duas vezes. Da segunda parte em diante,
 * só o texto novo. `repeat` = a pessoa tocou no alto-falante: o `say` da tela vale em qualquer parte.
 */
function screenSpeech({ heading, say, parts, part, question, repeat }) {
    const q = speakable(question);
    let text = say ? (part === 0 || repeat ? speakable(say) : '') : part === 0 ? slideSpeech({ heading, text: parts[0] ?? '' }) : speakable(parts[part]);
    if (q) {
        const asked = bare(q);
        text = text.replace(/([.!?…])\s+/g, '$1\n').split('\n').filter((f) => { const b = bare(f); return b && !asked.includes(b); }).join(' ');
    }
    return [text, q].filter(Boolean).join(' ');
}
/** Garantia da espera: se o aparelho não avisar que a fala acabou, a atividade libera depois deste tempo. */
const speechGuardMs = (text) => Math.min(60000, 2500 + text.length * 90);
exports.speechGuardMs = speechGuardMs;
/** Pergunta: `say` ou o enunciado. */
function questionSpeech(q) {
    return speakable(q.say || q.prompt);
}
/** Retorno depois da resposta: acerto = "Isso!" + explicação; erro = o porquê da opção (ou a explicação). */
function feedbackSpeech(correct, why) {
    const w = speakable(why);
    if (correct)
        return w ? `Isso! ${w}` : 'Isso! Você acertou.';
    return w ? `Quase! ${w}` : 'Quase! Vamos tentar a próxima.';
}
/** A narração vale para esta etapa? (curso com narração E aluno com a preferência ligada) */
function narrationFor(courseNarration, prefOn) {
    if (!courseNarration || prefOn === false)
        return null;
    return courseNarration;
}
const normLang = (l) => l.replace(/_/g, '-').toLowerCase();
/**
 * Voz do aparelho para o idioma pedido: primeiro a da mesma região (pt-BR), depois a do mesmo idioma (pt-PT).
 * Nunca devolve voz de outro idioma. Entre iguais, prefere a que funciona sem internet.
 */
function pickVoice(voices, lang) {
    const want = normLang(lang);
    const offlineFirst = (list) => list.find((v) => !/network/i.test(v.identifier)) ?? list[0] ?? null;
    return offlineFirst(voices.filter((v) => normLang(v.language) === want))
        ?? offlineFirst(voices.filter((v) => normLang(v.language).split('-')[0] === want.split('-')[0]));
}
