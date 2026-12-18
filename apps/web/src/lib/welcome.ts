/** Boas-vindas: uma vez por pessoa neste navegador (a marca fica no localStorage, só o fato de já ter visto). */
const key = (userId: string) => `folks.boas-vindas.${userId}`;
export function welcomeSeen(userId: string): boolean {
  try { return !!window.localStorage.getItem(key(userId)); } catch { return true; }
}
export function markWelcomeSeen(userId: string): void {
  try { window.localStorage.setItem(key(userId), '1'); } catch { /* sem armazenamento: aparece de novo, sem dano */ }
}
