import { htmlToText } from './html-text';
import { withDefs } from './svg-defs';

/**
 * Visual da tela da aula (slide.visualHtml), lido em blocos para as duas plataformas desenharem igual,
 * sem injetar HTML: figura (svg.vis), legenda (p.vcap), fichas (div.vchips) e fórmula/destaque (div.keq).
 */
export type Run = { t: string; b?: boolean; cyan?: boolean; small?: boolean };
export type SlideBlock =
  | { kind: 'svg'; svg: string; maxWidth?: number }
  | { kind: 'cap'; runs: Run[] }
  | { kind: 'chips'; chips: Run[][] }
  | { kind: 'keq'; small: boolean; lines: Run[][] }
  | { kind: 'text'; text: string };

/** texto do trecho, mantendo um espaço nas pontas quando o HTML tinha ("CH₃ <small>etanol</small>") */
const ent = (s: string) => { const t = htmlToText(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' '); return (/^\s/.test(s) && t ? ' ' : '') + t.trim() + (/\s$/.test(s) && t.trim() ? ' ' : ''); };

/** Trechos com <b> (ouro), <span> (ciano) e <small> (menor). */
export function runsOf(html: string): Run[] {
  const out: Run[] = [];
  const re = /<(b|strong|span|small)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let last = 0;
  for (const m of html.matchAll(re)) {
    const before = ent(html.slice(last, m.index));
    if (before) out.push({ t: before });
    const tag = m[1].toLowerCase();
    const t = ent(m[2]);
    if (t) out.push({ t, b: tag === 'b' || tag === 'strong', cyan: tag === 'span', small: tag === 'small' });
    last = (m.index ?? 0) + m[0].length;
  }
  const rest = ent(html.slice(last));
  if (rest) out.push({ t: rest });
  return out;
}

export function slideVisual(html?: string | null): SlideBlock[] {
  if (!html?.trim()) return [];
  const blocks: SlideBlock[] = [];
  const re = /<svg\b[\s\S]*?<\/svg>|<p class="vcap"[^>]*>[\s\S]*?<\/p>|<div class="vchips"[^>]*>[\s\S]*?<\/div>|<div class="keq[^"]*"[^>]*>[\s\S]*?<\/div>/gi;
  let last = 0;
  for (const m of html.matchAll(re)) {
    const gap = htmlToText(html.slice(last, m.index)).trim();
    if (gap) blocks.push({ kind: 'text', text: gap });
    const s = m[0];
    if (/^<svg/i.test(s)) {
      const mw = s.match(/max-width:\s*(\d+)px/);
      blocks.push({ kind: 'svg', svg: withDefs(s.replace(/\sstyle="[^"]*"/, '').replace(/\sclass="[^"]*"/, '')), maxWidth: mw ? Number(mw[1]) : undefined });
    } else if (/class="vcap"/.test(s)) blocks.push({ kind: 'cap', runs: runsOf(s.replace(/^<p[^>]*>|<\/p>$/g, '')) });
    else if (/class="vchips"/.test(s)) blocks.push({ kind: 'chips', chips: [...s.matchAll(/<span\b[^>]*>([\s\S]*?)<\/span>/g)].map((c) => runsOf(c[1])) });
    else {
      const inner = s.replace(/^<div[^>]*>|<\/div>$/g, '');
      blocks.push({ kind: 'keq', small: /class="keq[^"]*\bsm\b/.test(s), lines: inner.split(/<br\s*\/?>/i).map(runsOf).filter((l) => l.length) });
    }
    last = (m.index ?? 0) + s.length;
  }
  const tail = htmlToText(html.slice(last)).trim();
  if (tail) blocks.push({ kind: 'text', text: tail });
  return blocks;
}
