import { test } from 'node:test';
import assert from 'node:assert/strict';
import { certificateTitle, clock, examRules, examSecondsLeft } from '../src';

test('regras da prova: acertos necessários, tempo e tentativas', () => {
  const r = examRules({ questionCount: 9, passingScore: 80, timeLimitMinutes: 30, attemptsLeft: 1 });
  assert.match(r[0], /pelo menos 8 \(80%\)/);
  assert.match(r[1], /30 minutos/);
  assert.match(r[2], /1 tentativa\.$/);
  assert.match(examRules({ questionCount: 10, passingScore: 70, attemptsLeft: null })[2], /sem limite/);
});
test('tempo que falta usa a hora do servidor, não a do aparelho', () => {
  const s = { serverTime: '2026-12-16T12:00:00Z', expiresAt: '2026-12-16T12:10:00Z' };
  const device = Date.UTC(2020, 0, 1); // relógio do aparelho errado
  assert.equal(examSecondsLeft(s, device, device + 60_000), 540);
  assert.equal(examSecondsLeft(s, device, device + 3_600_000), 0);
  assert.equal(examSecondsLeft({ ...s, expiresAt: null }, device, device), null);
  assert.equal(clock(65), '1:05');
});
test('título do certificado do curso e do planeta', () => {
  assert.equal(certificateTitle({ type: 'COURSE', data: { courseTitle: 'Excel Iniciante' } }), 'Excel Iniciante');
  assert.equal(certificateTitle({ type: 'PLANET', data: { planetName: 'Excel' } }), 'Planeta Excel');
});
