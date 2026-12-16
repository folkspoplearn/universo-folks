"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.needsGuardian = exports.isEmailOk = exports.isPasswordOk = exports.PASSWORD_HINT = void 0;
exports.newPasswordProblem = newPasswordProblem;
exports.ageFromIso = ageFromIso;
/** Regras dos formulários de conta (cadastro, nova senha, convite), iguais às da API. */
exports.PASSWORD_HINT = 'Pelo menos 8 caracteres, com letras e números.';
const isPasswordOk = (v) => /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(v);
exports.isPasswordOk = isPasswordOk;
const isEmailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
exports.isEmailOk = isEmailOk;
/** Problema da senha nova e da repetição (null = tudo certo). */
function newPasswordProblem(password, again) {
    if (!(0, exports.isPasswordOk)(password))
        return 'A senha precisa ter pelo menos 8 caracteres, com letras e números.';
    if (password !== again)
        return 'As duas senhas não são iguais.';
    return null;
}
/** Idade completa para AAAA-MM-DD. */
function ageFromIso(iso, today = new Date()) {
    const [y, m, d] = iso.split('-').map(Number);
    const month = today.getMonth() + 1;
    return today.getFullYear() - y - (month < m || (month === m && today.getDate() < d) ? 1 : 0);
}
/** Menor de 12 anos: um dos pais ou responsável autoriza o cadastro (LGPD). */
const needsGuardian = (iso, today = new Date()) => ageFromIso(iso, today) < 12;
exports.needsGuardian = needsGuardian;
