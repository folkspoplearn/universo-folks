import { boardOf, type Board } from './board';
import { htmlToText } from './html-text';
import { withDefs } from './svg-defs';

export { htmlToText };

/**
 * Visual de uma questão em dados, sem injetar HTML na tela (as duas plataformas desenham igual).
 * Formatos do conteúdo do Claude: SVG; HTML com frase de lacuna (gapln/gapb) ou diálogo (dlgq: dlgctx + dlgb them/me).
 */
export type QuestionVisual = (
  | { kind: 'svg'; svg: string }
  | { kind: 'board'; board: Board }
  | { kind: 'image'; url: string }
  | { kind: 'gap'; parts: Array<{ text: string } | { blank: true }> }
  | { kind: 'dialog'; context?: string; lines: Array<{ who: 'them' | 'me'; text: string }> }
  | { kind: 'text'; text: string }
) & {
  /**
   * Personagem(ns) do elenco fixo que aparece(m) grande(s) na tela da pergunta, com o texto no balão
   * (layout A do protótipo, 2026-11-24). Chaves: thais, marcos, julia, rafael, ana, pedro, samira, isabel, thiago.
   */
  speaker?: string[];
};

const PROTOTYPE = /class="(?:k(?:vis|qv|grp|gps|robo|addv|mil|seq|cash|price|bars|leg|nest|name|eq|lista)\b)/;

export function parseVisual(v?: { kind: string; svg?: string; html?: string; url?: string; speaker?: unknown } | null): QuestionVisual | null {
  if (!v) return null;
  const parsed = parseVisualBody(v);
  const speaker = Array.isArray(v.speaker) ? v.speaker.filter((k): k is string => typeof k === 'string' && k.length > 0) : [];
  return parsed && speaker.length ? { ...parsed, speaker } : parsed;
}

function parseVisualBody(v: { kind: string; svg?: string; html?: string; url?: string }): QuestionVisual | null {
  // Escola: o visual vem montado com as classes do protótipo (grade do robô, conta com figuras, cartaz...), às vezes marcado como SVG
  const source = v.svg || v.html || '';
  if (/^\s*<(?!svg\b)/.test(source) && PROTOTYPE.test(source)) { const board = boardOf(source); return board && { kind: 'board', board }; }
  if (v.kind === 'SVG' && v.svg) return { kind: 'svg', svg: withDefs(v.svg) };
  if ((v.kind === 'IMAGE' || v.kind === 'URL') && v.url) return { kind: 'image', url: v.url };
  const html = v.html ?? '';
  if (!html) return null;
  if (/class="gapln"/.test(html)) {
    const inner = html.replace(/^[\s\S]*?<div class="gapln">/, '').replace(/<\/div>\s*$/, '');
    const parts: Array<{ text: string } | { blank: true }> = [];
    for (const [k, seg] of inner.split(/<b class="gapb">[\s\S]*?<\/b>/).entries()) {
      if (k > 0) parts.push({ blank: true });
      const t = htmlToText(seg);
      if (t) parts.push({ text: t });
    }
    return { kind: 'gap', parts };
  }
  if (/class="dlgq"/.test(html)) {
    const ctx = html.match(/<div class="dlgctx">([\s\S]*?)<\/div>/);
    const lines = [...html.matchAll(/<div class="dlgb (them|me)">([\s\S]*?)<\/div>/g)].map((m) => ({ who: m[1] as 'them' | 'me', text: htmlToText(m[2]) }));
    return { kind: 'dialog', context: ctx ? htmlToText(ctx[1]) : undefined, lines };
  }
  const text = htmlToText(html);
  return text ? { kind: 'text', text } : null;
}
