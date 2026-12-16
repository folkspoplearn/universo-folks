import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageFromIso, isEmailOk, isPasswordOk, needsGuardian, newPasswordProblem } from '../src';

test('senha: 8 caracteres, com letra e número, e repetição igual', () => {
  assert.ok(isPasswordOk('cafe1234'));
  for (const bad of ['cafe123', 'cafecafe', '12345678', '']) assert.equal(isPasswordOk(bad), false);
  assert.equal(newPasswordProblem('cafe1234', 'cafe1234'), null);
  assert.match(newPasswordProblem('cafe1234', 'cafe1235')!, /não são iguais/);
  assert.match(newPasswordProblem('curta1', 'curta1')!, /8 caracteres/);
});

test('e-mail e idade (faz 12 anos no próprio dia)', () => {
  assert.ok(isEmailOk(' ana@teste.example '));
  assert.equal(isEmailOk('ana@teste'), false);
  const today = new Date(2026, 11, 16);
  assert.equal(ageFromIso('2014-12-16', today), 12);
  assert.equal(needsGuardian('2014-12-16', today), false);
  assert.equal(needsGuardian('2014-12-17', today), true);
});
