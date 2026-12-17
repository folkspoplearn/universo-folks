/** Leitura tolerante do JSON do conteúdo: o que vier no formato errado vira vazio, nunca erro na tela. */
export type Raw = Record<string, unknown>;
export const isRec = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
export const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const recs = (v: unknown): Raw[] => arr(v).filter(isRec);
export const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
export const opt = (v: unknown): string | undefined => str(v) || undefined;
export const num = (v: unknown, d = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/** Embaralha sempre do mesmo jeito para o mesmo texto: a certa vem primeiro no conteúdo, e a tela não pode trocar a ordem a cada desenho. */
export function steadyShuffle<T>(list: T[], seed: string): T[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9;
    const j = ((h ^ (h >>> 13)) >>> 0) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
