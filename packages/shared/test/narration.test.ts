import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feedbackSpeech, narrationFor, pickVoice, questionSpeech, screenSpeech, slideSpeech, speakable, speechGuardMs } from '../src/narration';

test('tela: usa o say; sem ele, título + texto (sem repetir o título)', () => {
  assert.equal(slideSpeech({ heading: 'A de abelha', text: 'Esta é a letra A.', say: 'Esta é a letra á, de abelha!' }), 'Esta é a letra á, de abelha!');
  assert.equal(slideSpeech({ heading: 'Toque e conte', text: 'Toque em cada figura.' }), 'Toque e conte. Toque em cada figura.');
  assert.equal(slideSpeech({ heading: 'Toque', text: 'Toque em cada figura.' }), 'Toque em cada figura.');
  assert.equal(slideSpeech({ heading: 'Partes', text: '', textParts: ['Primeiro.', 'Depois.'] }), 'Partes. Primeiro. Depois.');
});

test('pergunta: usa o say; sem ele, o enunciado', () => {
  assert.equal(questionSpeech({ prompt: 'Qual figura começa com A?', say: 'Qual figura começa com a letra á?' }), 'Qual figura começa com a letra á?');
  assert.equal(questionSpeech({ prompt: 'Quantos são?' }), 'Quantos são?');
});

test('a voz não lê HTML nem markdown', () => {
  assert.equal(speakable('You <b class="gapb">___</b> **happy**.'), 'You … happy.');
});

test('retorno de acerto e erro', () => {
  assert.equal(feedbackSpeech(true, 'São 3.'), 'Isso! São 3.');
  assert.equal(feedbackSpeech(false, 'ABELHA começa com A.'), 'Quase! ABELHA começa com A.');
  assert.equal(feedbackSpeech(true), 'Isso! Você acertou.');
});

test('narração só com curso narrado e preferência ligada', () => {
  assert.equal(narrationFor('auto', true), 'auto');
  assert.equal(narrationFor('auto', undefined), 'auto', 'preferência ainda carregando: vale o curso');
  assert.equal(narrationFor('auto', false), null, 'desligou nos Ajustes: nem o automático fala');
  assert.equal(narrationFor(null, true), null);
  assert.equal(narrationFor('button', true), 'button');
});

test('voz do aparelho: pt-BR primeiro, outro português depois, nunca outro idioma', () => {
  const v = (identifier: string, language: string) => ({ identifier, language });
  const en = v('en-us-x-sfg-local', 'en-US'), pt = v('pt-pt-x-jmn-local', 'pt-PT');
  const net = v('pt-br-x-afs-network', 'pt-BR'), br = v('pt-br-x-afs-local', 'pt-BR');
  assert.equal(pickVoice([en, pt, net, br], 'pt-BR'), br);
  assert.equal(pickVoice([en, pt, net], 'pt-BR'), net);
  assert.equal(pickVoice([en, pt], 'pt-BR'), pt);
  assert.equal(pickVoice([en], 'pt-BR'), null);
  assert.equal(pickVoice([br, en], 'en-US'), en);
  assert.equal(pickVoice([en, v('x', 'pt_BR')], 'pt-BR')?.identifier, 'x');
});

test('tela da aula: a explicação é falada antes da pergunta, sem repetir frase', () => {
  const s = { heading: 'Letras com som', parts: ['A letra B faz o som de bola.', 'Agora é com você.'] };
  assert.equal(screenSpeech({ ...s, part: 0 }), 'Letras com som. A letra B faz o som de bola.');
  assert.equal(screenSpeech({ ...s, part: 1, question: 'Qual começa com B?' }), 'Agora é com você. Qual começa com B?', 'da segunda parte em diante, só o texto novo');
  assert.equal(screenSpeech({ heading: 'Conte', parts: ['Os números crescem. Toque no maior número.'], part: 0, question: 'Toque no maior número!' }), 'Conte. Os números crescem. Toque no maior número!');
  assert.equal(screenSpeech({ heading: 'Conte', parts: ['Toque em cada figura.'], part: 0, question: 'Quantos são 3.000?' }), 'Conte. Toque em cada figura. Quantos são 3.000?');
  assert.equal(screenSpeech({ heading: 'Cores', parts: ['Vermelho é [[red]].'], part: 0, question: 'Toque no [[red]].' }), 'Cores. Vermelho é [[red]]. Toque no [[red]].', 'o inglês continua marcado para a voz certa');
});

test('tela com say: lido ao abrir; nas partes seguintes só quando a pessoa pede de novo', () => {
  const s = { heading: 'A', say: 'Esta é a letra á.', parts: ['Um.', 'Dois.'] };
  assert.equal(screenSpeech({ ...s, part: 0 }), 'Esta é a letra á.');
  assert.equal(screenSpeech({ ...s, part: 1, question: 'Qual é?' }), 'Qual é?');
  assert.equal(screenSpeech({ ...s, part: 1, question: 'Qual é?', repeat: true }), 'Esta é a letra á. Qual é?');
});

test('a garantia da espera cresce com o texto e tem teto', () => {
  assert.ok(speechGuardMs('a'.repeat(200)) > speechGuardMs('a'.repeat(50)));
  assert.equal(speechGuardMs('a'.repeat(5000)), 60_000);
});
