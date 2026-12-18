'use client';

/**
 * Peças do layout do protótipo do cliente (estilos/universo-folks.css, gerado em app/estudar/proto.css).
 * Cada componente diz a classe do protótipo que reproduz. O CSS só vale dentro do contêiner `.uf` (área de estudo).
 */
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  PROTO_ICONS, astroSvg, outfitOf, planetSvg, protoShade,
  type AstroLook, type AstroMood, type PlanetVisual, type ProtoIcon,
} from '@folks/shared';
import { useSession } from '@/lib/session';

export const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');
/** variáveis CSS do protótipo (`--th`, `--a`...) em style */
export const vars = (o: Record<string, string | number>) => o as unknown as CSSProperties;

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Ícone do protótipo (objeto IC) como texto SVG. */
export const ic = (n: ProtoIcon) => PROTO_ICONS[n];

/** SVG que veio do conteúdo (MASTER): tira script, manipuladores de evento e javascript:. */
export function cleanSvg(svg: string): string {
  return svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|xlink:href)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '');
}

type RawTag = 'span' | 'div' | 'button' | 'i' | 'p' | 'a';
/** Elemento cujo conteúdo é um trecho de HTML/SVG nosso (ícones, astronauta, planeta). */
export function Raw({ as = 'span', html, href, ...p }: { as?: RawTag; html: string } & Omit<HTMLAttributes<HTMLElement>, 'children' | 'dangerouslySetInnerHTML'> & { type?: string; disabled?: boolean; onClick?: () => void; href?: string }) {
  // com href vira link do Next (navegação sem recarregar a página)
  const T = (href ? Link : as) as ElementType;
  return <T {...p} {...(href ? { href } : {})} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Ícone solto (tamanho fixo, herda a cor). */
export function Icon({ name, size, style }: { name: ProtoIcon; size?: number; style?: CSSProperties }) {
  // sem `size`, o próprio CSS do protótipo dimensiona o svg (.pill svg, .tab svg, .back svg...)
  return <Raw className="icn" html={ic(name)} aria-hidden style={size ? { display: 'inline-flex', width: size, height: size, flex: 'none', ...style } : { display: 'contents' }} />;
}

/** Roupa do astronauta (Hangar): vale em todas as telas, como no protótipo. */
export function useOutfit() {
  const { api } = useSession();
  const q = useQuery({ queryKey: ['hangar'], queryFn: () => api.me.hangar(), staleTime: 5 * 60_000 });
  return useMemo(() => outfitOf(q.data), [q.data]);
}

/** O astronauta do protótipo (SVG do @folks/shared) com a roupa do Hangar e o figurino do planeta. */
export function Astro({ mood = 'idle', look, className }: { mood?: AstroMood; look?: AstroLook | null; className?: string }) {
  const outfit = useOutfit();
  const html = useMemo(() => astroSvg({ mood, look, suit: outfit as Record<string, string> }), [mood, look, outfit]);
  return <Raw className={cx('aw', className)} data-mood={mood} role="img" aria-label="Astronauta da Folks" html={html} />;
}

/** .guide + .bubble: o astronauta com o balão de fala. */
export function Guide({ mood = 'idle', look, children, className }: { mood?: AstroMood; look?: AstroLook | null; children: ReactNode; className?: string }) {
  return <div className={cx('guide', className)}><Astro mood={mood} look={look} /><div className="bubble">{children}</div></div>;
}

/** Cores do tema do planeta (cols do protótipo): visual.colors, com reserva no themeColor. */
export function themeCols(p: { visual?: PlanetVisual | null; themeColor?: string | null } | null | undefined): string[] {
  const c = p?.visual?.colors?.filter(Boolean) ?? [];
  const base = c[0] ?? p?.themeColor ?? '#9b7bff';
  return [base, c[1] ?? protoShade(base, -0.7), c[2] ?? protoShade(base, 0.6), c[3] ?? c[2] ?? protoShade(base, 0.3)];
}

type Art = { visual?: PlanetVisual | null; themeColor?: string | null; soon?: boolean };
const thumbHtml = (p: Art, cls: string) =>
  planetSvg({ cols: themeCols(p), orb: p.visual?.orbitIcons, ring: p.visual?.ring !== false, soon: p.soon }).replace('<svg ', `<svg class="${cls}" `);

/** planetSVG(t, cls) do protótipo: só o planeta. */
export function PlanetThumb({ cls = 'th', ...p }: Art & { cls?: string }) {
  const html = useMemo(() => thumbHtml(p, cls), [p.visual, p.themeColor, p.soon, cls]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Raw className="icn" style={{ display: 'contents' }} html={html} />;
}

/** .part (planetArt): o planeta com o astronauta do tema em pé em cima. */
export function PlanetArt({ size = 88, ...p }: Art & { size?: number }) {
  const outfit = useOutfit();
  const html = useMemo(() => {
    const astro = astroSvg({ mood: 'idle', look: p.visual?.look, suit: outfit as Record<string, string> });
    return `${thumbHtml(p, 'th')}<span class="aw" data-mood="idle" aria-hidden="true">${astro}</span>`;
  }, [p.visual, p.themeColor, p.soon, outfit]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Raw className="part" style={vars({ '--s': `${size}px`, '--r': p.visual?.ring !== false ? 0.195 : 0.23 })} html={html} aria-hidden />;
}

/** .tint: o brilho na cor do planeta no fundo das telas de planeta, trilha, aula e prática. */
export function Tint({ th, th2 }: { th: string; th2: string }) {
  return <div className="tint" style={vars({ '--th': th, '--th2': th2 })} />;
}

export function Eyebrow({ children, color, className }: { children: ReactNode; color?: string; className?: string }) {
  return <span className={cx('eyebrow', className)} style={color ? { color } : undefined}>{children}</span>;
}

/** .bar: barra de progresso âmbar → ouro. */
export function Bar({ value, style }: { value: number; style?: CSSProperties }) {
  const v = Math.max(0, Math.min(100, value || 0));
  return <span className="bar" style={style} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${v}%` }} /></span>;
}

/** .tag (.t-free, .t-prem, .t-cert). */
export function Tag({ kind, children }: { kind?: 'free' | 'prem' | 'cert'; children: ReactNode }) {
  return <span className={cx('tag', kind && `t-${kind}`)}>{children}</span>;
}

/** .sech: título da seção com ação à direita. */
export function SecHead({ title, action, href, count }: { title: string; action?: string; href?: string; count?: string }) {
  return (
    <div className="sech">
      <h2>{title}</h2>
      {count && <span className="count">{count}</span>}
      {action && href && <Link href={href}>{action}</Link>}
    </div>
  );
}

/** .back: pílula de voltar com seta. */
export function Back({ href, children }: { href: string; children: ReactNode }) {
  return <Link className="back" href={href}><Icon name="l" />{children}</Link>;
}

/** .chip: pílula de filtro, com contador opcional (.n). */
export function Chip({ label, on, onClick, n }: { label: string; on: boolean; onClick: () => void; n?: number }) {
  return <button className={cx('chip', on && 'on')} onClick={onClick} aria-pressed={on}>{label}{n != null && <span className="n">{n}</span>}</button>;
}

/** .go: o "botão" pequeno do cartão (Começar, Continuar, Liberar, Em produção). */
export function GoChip({ label, kind = 'go' }: { label: string; kind?: 'go' | 'prem' | 'soon' }) {
  return <span className={cx('go', kind !== 'go' && kind)}>{label}{kind === 'go' && <Icon name="r" />}</span>;
}

/** .omark: as iniciais da empresa num quadrado verde-azulado. */
function OrgMark({ name, size = 30 }: { name: string; size?: number }) {
  const ini = name.split(/\s+/).filter((w) => w.length > 2 || /^[A-ZÁ-Ú]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || name.slice(0, 2).toUpperCase();
  return <span className="omark" title={name} aria-label={name} style={{ width: size, height: size, fontSize: size * 0.36 }}>{ini}</span>;
}

/** .hud: logo à esquerda; jornada (dias seguidos), XP e Premium (ou a marca da empresa) à direita. */
export function Hud({ streak, xp, premium }: { streak: number; xp: number; premium?: boolean }) {
  const { api, context } = useSession();
  const inCompany = context?.mode === 'TENANT';
  const contexts = useQuery({ queryKey: ['contexts'], queryFn: () => api.auth.contexts(), enabled: inCompany, staleTime: 5 * 60_000 });
  const org = inCompany ? contexts.data?.find((c) => c.mode === 'TENANT' && c.tenantId === context?.tenantId)?.label : undefined;
  return (
    <div className="hud">
      <Image className="logo" src="/folks-logo.png" alt="Folks Poplearning" width={317} height={133} priority />
      <div className="stats">
        <span className="pill" title="Jornada: dias seguidos"><Icon name="fire" />{streak}</span>
        <span className="pill" title="XP"><Icon name="xp" />{xp}</span>
        {inCompany ? (org ? <OrgMark name={org} /> : null) : premium && <span className="pill" title="Premium"><Icon name="gem" /></span>}
      </div>
    </div>
  );
}

/** .thero: cabeçalho do planeta com o gradiente da cor do tema. */
export function Hero({ a, b, eyebrow = 'Planeta', title, desc, meta, tags, art, compact, children }: {
  a: string; b: string; eyebrow?: string; title: string; desc?: string | null; meta?: string; tags?: ReactNode; art: ReactNode; compact?: boolean; children?: ReactNode;
}) {
  return (
    <div className={cx('thero', compact && 'chero')} style={vars({ '--a': a, '--b': b })}>
      <div className="txt">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {!!desc && <p>{desc}</p>}
        {!!meta && <span className="meta">{meta}</span>}
        {tags && <div className="tags">{tags}</div>}
        {children}
      </div>
      <div className="art">{art}</div>
    </div>
  );
}
