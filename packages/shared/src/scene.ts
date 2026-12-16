import { CHARACTERS, type CharacterMood } from './characters';
import type { SheetSpec } from './sheet';

/** Cena antes da resposta (ver publicScene no content-ingest): a API não manda nada que revele a alternativa certa. */
export interface PublicScene { kind: 'SERVICE' | 'SHEET'; says: string; who?: string; label?: string; sheet?: SheetSpec }
export interface SceneReaction { text: string; reaction: string; satisfaction?: number; why?: string }
/** Cena depois da correção. */
export type SceneResult =
  | { kind: 'SERVICE'; chosen?: SceneReaction; best?: SceneReaction; principle?: string }
  | { kind: 'SHEET'; sheet: SheetSpec; caption?: string };

/** Humor do cliente pela satisfação (0 a 100). */
export const moodOf = (satisfaction?: number): CharacterMood => (satisfaction === undefined ? 'neutral' : satisfaction >= 70 ? 'happy' : satisfaction >= 45 ? 'unsure' : 'upset');

/** Desenho do personagem (SVG do cliente), do busto para cima; null se a cena citar alguém sem desenho. */
export function characterArt(key: string | undefined, mood: CharacterMood = 'neutral'): string | null {
  const c = key ? CHARACTERS[key] : undefined;
  return c ? c.art[mood].replace('viewBox="0 0 140 215"', 'viewBox="14 0 112 112"') : null;
}
/** "Pedro · coordenador de vendas" (a cena pode trazer o próprio rótulo, ex.: "Ana · ao telefone"). */
export function sceneLabel(s: Pick<PublicScene, 'who' | 'label'>): string {
  if (s.label) return s.label;
  const c = s.who ? CHARACTERS[s.who] : undefined;
  return c ? `${c.name} · ${c.role}` : '';
}
