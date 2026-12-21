"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const narration_1 = require("../src/narration");
(0, node_test_1.test)('tela: usa o say; sem ele, título + texto (sem repetir o título)', () => {
    strict_1.default.equal((0, narration_1.slideSpeech)({ heading: 'A de abelha', text: 'Esta é a letra A.', say: 'Esta é a letra á, de abelha!' }), 'Esta é a letra á, de abelha!');
    strict_1.default.equal((0, narration_1.slideSpeech)({ heading: 'Toque e conte', text: 'Toque em cada figura.' }), 'Toque e conte. Toque em cada figura.');
    strict_1.default.equal((0, narration_1.slideSpeech)({ heading: 'Toque', text: 'Toque em cada figura.' }), 'Toque em cada figura.');
    strict_1.default.equal((0, narration_1.slideSpeech)({ heading: 'Partes', text: '', textParts: ['Primeiro.', 'Depois.'] }), 'Partes. Primeiro. Depois.');
});
(0, node_test_1.test)('pergunta: usa o say; sem ele, o enunciado', () => {
    strict_1.default.equal((0, narration_1.questionSpeech)({ prompt: 'Qual figura começa com A?', say: 'Qual figura começa com a letra á?' }), 'Qual figura começa com a letra á?');
    strict_1.default.equal((0, narration_1.questionSpeech)({ prompt: 'Quantos são?' }), 'Quantos são?');
});
(0, node_test_1.test)('a voz não lê HTML nem markdown', () => {
    strict_1.default.equal((0, narration_1.speakable)('You <b class="gapb">___</b> **happy**.'), 'You … happy.');
});
(0, node_test_1.test)('retorno de acerto e erro', () => {
    strict_1.default.equal((0, narration_1.feedbackSpeech)(true, 'São 3.'), 'Isso! São 3.');
    strict_1.default.equal((0, narration_1.feedbackSpeech)(false, 'ABELHA começa com A.'), 'Quase! ABELHA começa com A.');
    strict_1.default.equal((0, narration_1.feedbackSpeech)(true), 'Isso! Você acertou.');
});
(0, node_test_1.test)('narração só com curso narrado e preferência ligada', () => {
    strict_1.default.equal((0, narration_1.narrationFor)('auto', true), 'auto');
    strict_1.default.equal((0, narration_1.narrationFor)('auto', undefined), 'auto', 'preferência ainda carregando: vale o curso');
    strict_1.default.equal((0, narration_1.narrationFor)('auto', false), null, 'desligou nos Ajustes: nem o automático fala');
    strict_1.default.equal((0, narration_1.narrationFor)(null, true), null);
    strict_1.default.equal((0, narration_1.narrationFor)('button', true), 'button');
});
(0, node_test_1.test)('voz do aparelho: pt-BR primeiro, outro português depois, nunca outro idioma', () => {
    const v = (identifier, language) => ({ identifier, language });
    const en = v('en-us-x-sfg-local', 'en-US'), pt = v('pt-pt-x-jmn-local', 'pt-PT');
    const net = v('pt-br-x-afs-network', 'pt-BR'), br = v('pt-br-x-afs-local', 'pt-BR');
    strict_1.default.equal((0, narration_1.pickVoice)([en, pt, net, br], 'pt-BR'), br);
    strict_1.default.equal((0, narration_1.pickVoice)([en, pt, net], 'pt-BR'), net);
    strict_1.default.equal((0, narration_1.pickVoice)([en, pt], 'pt-BR'), pt);
    strict_1.default.equal((0, narration_1.pickVoice)([en], 'pt-BR'), null);
    strict_1.default.equal((0, narration_1.pickVoice)([br, en], 'en-US'), en);
    strict_1.default.equal((0, narration_1.pickVoice)([en, v('x', 'pt_BR')], 'pt-BR')?.identifier, 'x');
});
(0, node_test_1.test)('tela da aula: a explicação é falada antes da pergunta, sem repetir frase', () => {
    const s = { heading: 'Letras com som', parts: ['A letra B faz o som de bola.', 'Agora é com você.'] };
    strict_1.default.equal((0, narration_1.screenSpeech)({ ...s, part: 0 }), 'Letras com som. A letra B faz o som de bola.');
    strict_1.default.equal((0, narration_1.screenSpeech)({ ...s, part: 1, question: 'Qual começa com B?' }), 'Agora é com você. Qual começa com B?', 'da segunda parte em diante, só o texto novo');
    strict_1.default.equal((0, narration_1.screenSpeech)({ heading: 'Conte', parts: ['Os números crescem. Toque no maior número.'], part: 0, question: 'Toque no maior número!' }), 'Conte. Os números crescem. Toque no maior número!');
    strict_1.default.equal((0, narration_1.screenSpeech)({ heading: 'Conte', parts: ['Toque em cada figura.'], part: 0, question: 'Quantos são 3.000?' }), 'Conte. Toque em cada figura. Quantos são 3.000?');
    strict_1.default.equal((0, narration_1.screenSpeech)({ heading: 'Cores', parts: ['Vermelho é [[red]].'], part: 0, question: 'Toque no [[red]].' }), 'Cores. Vermelho é [[red]]. Toque no [[red]].', 'o inglês continua marcado para a voz certa');
});
(0, node_test_1.test)('tela com say: lido ao abrir; nas partes seguintes só quando a pessoa pede de novo', () => {
    const s = { heading: 'A', say: 'Esta é a letra á.', parts: ['Um.', 'Dois.'] };
    strict_1.default.equal((0, narration_1.screenSpeech)({ ...s, part: 0 }), 'Esta é a letra á.');
    strict_1.default.equal((0, narration_1.screenSpeech)({ ...s, part: 1, question: 'Qual é?' }), 'Qual é?');
    strict_1.default.equal((0, narration_1.screenSpeech)({ ...s, part: 1, question: 'Qual é?', repeat: true }), 'Esta é a letra á. Qual é?');
});
(0, node_test_1.test)('a garantia da espera cresce com o texto e tem teto', () => {
    strict_1.default.ok((0, narration_1.speechGuardMs)('a'.repeat(200)) > (0, narration_1.speechGuardMs)('a'.repeat(50)));
    strict_1.default.equal((0, narration_1.speechGuardMs)('a'.repeat(5000)), 60000);
});
