import { astroSvgRaw } from './astro-art';

/** Figurino do tema (cabeça, pose, objeto, costas), vindo de `visual.look` do planeta. */
export interface AstroLook { head?: string; pose?: string; prop?: string; back?: string; chest?: boolean }
export type AstroMood = 'idle' | 'wave' | 'celebrate';

/** SVG (texto) do astronauta do protótipo, com a roupa do Hangar (`suit`) e o figurino do tema (`look`). */
export function astroSvg(o: { mood?: AstroMood; look?: AstroLook | null; suit?: Record<string, string> } = {}): string {
  return astroSvgRaw(o) as string;
}
