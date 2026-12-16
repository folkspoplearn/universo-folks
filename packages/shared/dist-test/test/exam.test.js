"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const src_1 = require("../src");
(0, node_test_1.test)('regras da prova: acertos necessários, tempo e tentativas', () => {
    const r = (0, src_1.examRules)({ questionCount: 9, passingScore: 80, timeLimitMinutes: 30, attemptsLeft: 1 });
    strict_1.default.match(r[0], /pelo menos 8 \(80%\)/);
    strict_1.default.match(r[1], /30 minutos/);
    strict_1.default.match(r[2], /1 tentativa\.$/);
    strict_1.default.match((0, src_1.examRules)({ questionCount: 10, passingScore: 70, attemptsLeft: null })[2], /sem limite/);
});
(0, node_test_1.test)('tempo que falta usa a hora do servidor, não a do aparelho', () => {
    const s = { serverTime: '2026-12-16T12:00:00Z', expiresAt: '2026-12-16T12:10:00Z' };
    const device = Date.UTC(2020, 0, 1); // relógio do aparelho errado
    strict_1.default.equal((0, src_1.examSecondsLeft)(s, device, device + 60000), 540);
    strict_1.default.equal((0, src_1.examSecondsLeft)(s, device, device + 3600000), 0);
    strict_1.default.equal((0, src_1.examSecondsLeft)({ ...s, expiresAt: null }, device, device), null);
    strict_1.default.equal((0, src_1.clock)(65), '1:05');
});
(0, node_test_1.test)('título do certificado do curso e do planeta', () => {
    strict_1.default.equal((0, src_1.certificateTitle)({ type: 'COURSE', data: { courseTitle: 'Excel Iniciante' } }), 'Excel Iniciante');
    strict_1.default.equal((0, src_1.certificateTitle)({ type: 'PLANET', data: { planetName: 'Excel' } }), 'Planeta Excel');
});
