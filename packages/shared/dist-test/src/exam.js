"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fitCertificate = exports.CERTIFICATE_SIZE = exports.clock = exports.certificatePath = exports.certificateTitle = void 0;
exports.examRules = examRules;
exports.examSecondsLeft = examSecondsLeft;
const certificateTitle = (c) => (c.type === 'PLANET' ? `Planeta ${c.data.planetName ?? ''}`.trim() : c.data.courseTitle ?? 'Curso');
exports.certificateTitle = certificateTitle;
const certificatePath = (code) => `/certificado/${code}`;
exports.certificatePath = certificatePath;
/** Regras da prova, em frases curtas, para mostrar antes de começar. */
function examRules(e) {
    const need = Math.ceil((e.questionCount * e.passingScore) / 100);
    return [
        `${e.questionCount} questões. Para passar, acerte pelo menos ${need} (${e.passingScore}%).`,
        e.timeLimitMinutes ? `Você tem ${e.timeLimitMinutes} minutos. O tempo continua contando se você sair.` : 'Sem limite de tempo.',
        e.attemptsLeft === null ? 'Tentativas sem limite.' : e.attemptsLeft > 0 ? `Você tem ${e.attemptsLeft} ${e.attemptsLeft === 1 ? 'tentativa' : 'tentativas'}.` : 'Esta é uma tentativa extra.',
        'Dá para voltar e mudar as respostas antes de enviar.',
    ];
}
/** Segundos que faltam, pela hora do servidor; null = sem tempo. `startedAt` é o Date.now() do aparelho ao receber a prova. */
function examSecondsLeft(s, startedAt, now) {
    if (!s.expiresAt)
        return null;
    const total = new Date(s.expiresAt).getTime() - new Date(s.serverTime).getTime();
    return Math.max(0, Math.round((total - (now - startedAt)) / 1000));
}
const clock = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
exports.clock = clock;
/** Certificado (A4 paisagem) dimensionado para caber na tela do celular. */
exports.CERTIFICATE_SIZE = { width: 1123, height: 794 };
const fitCertificate = (html) => html.replace(/<head>/i, `<head><meta name="viewport" content="width=${exports.CERTIFICATE_SIZE.width}">`);
exports.fitCertificate = fitCertificate;
