"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const src_1 = require("../src");
(0, node_test_1.test)('senha: 8 caracteres, com letra e número, e repetição igual', () => {
    strict_1.default.ok((0, src_1.isPasswordOk)('cafe1234'));
    for (const bad of ['cafe123', 'cafecafe', '12345678', ''])
        strict_1.default.equal((0, src_1.isPasswordOk)(bad), false);
    strict_1.default.equal((0, src_1.newPasswordProblem)('cafe1234', 'cafe1234'), null);
    strict_1.default.match((0, src_1.newPasswordProblem)('cafe1234', 'cafe1235'), /não são iguais/);
    strict_1.default.match((0, src_1.newPasswordProblem)('curta1', 'curta1'), /8 caracteres/);
});
(0, node_test_1.test)('e-mail e idade (faz 12 anos no próprio dia)', () => {
    strict_1.default.ok((0, src_1.isEmailOk)(' ana@teste.example '));
    strict_1.default.equal((0, src_1.isEmailOk)('ana@teste'), false);
    const today = new Date(2026, 11, 16);
    strict_1.default.equal((0, src_1.ageFromIso)('2014-12-16', today), 12);
    strict_1.default.equal((0, src_1.needsGuardian)('2014-12-16', today), false);
    strict_1.default.equal((0, src_1.needsGuardian)('2014-12-17', today), true);
});
