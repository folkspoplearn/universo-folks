/** Regras dos formulários de conta (cadastro, nova senha, convite), iguais às da API. */
export const PASSWORD_HINT = 'Pelo menos 8 caracteres, com letras e números.';
export const isPasswordOk = (v: string) => /^(?=.*[A-Za-z])(?=.*\d).{8,}$/.test(v);
export const isEmailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

/** Problema da senha nova e da repetição (null = tudo certo). */
export function newPasswordProblem(password: string, again: string): string | null {
  if (!isPasswordOk(password)) return 'A senha precisa ter pelo menos 8 caracteres, com letras e números.';
  if (password !== again) return 'As duas senhas não são iguais.';
  return null;
}

/** Idade completa para AAAA-MM-DD. */
export function ageFromIso(iso: string, today = new Date()): number {
  const [y, m, d] = iso.split('-').map(Number);
  const month = today.getMonth() + 1;
  return today.getFullYear() - y - (month < m || (month === m && today.getDate() < d) ? 1 : 0);
}
/** Menor de 12 anos: um dos pais ou responsável autoriza o cadastro (LGPD). */
export const needsGuardian = (iso: string, today = new Date()) => ageFromIso(iso, today) < 12;
