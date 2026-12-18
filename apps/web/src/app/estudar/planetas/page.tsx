'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { planetName, planetSerie, serieName, type PlanetCard } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading } from '@/components/ui';
import { Chip, Hud, Icon, PlanetArt, Tag, themeCols } from '@/components/proto/ui';

type Filter = 'todos' | 'andamento' | 'vida' | 'trabalho' | 'escola' | 'free' | 'prem' | 'cert';
const FILTERS: [Filter, string][] = [['todos', 'Todos'], ['andamento', 'Em andamento'], ['vida', 'Para a vida'], ['trabalho', 'Para o trabalho'], ['escola', 'Para a escola'], ['free', 'Grátis'], ['prem', 'Premium'], ['cert', 'Com certificado']];
const CAT: Partial<Record<Filter, string>> = { vida: 'para-a-vida', trabalho: 'para-o-trabalho', escola: 'para-a-escola' };

function match(p: PlanetCard, f: Filter) {
  if (f === 'todos') return true;
  if (f === 'andamento') return p.inProgress;
  if (CAT[f]) return p.category.slug === CAT[f];
  if (f === 'free') return p.badges.includes('GRATIS');
  if (f === 'prem') return p.badges.includes('PREMIUM');
  return p.badges.includes('CERTIFICADO');
}
const planetMeta = (p: PlanetCard) => {
  const s = planetSerie(p.name);
  return `${p.courseCount} ${p.courseCount === 1 ? 'curso' : 'cursos'} · ${s ? serieName(s) : p.comingSoon ? 'em breve' : p.badges.includes('GRATIS') ? 'grátis' : 'premium'}`;
};

/** Cursos (courses() do protótipo): busca, filtros em pílulas e a lista de planetas. */
export default function Planetas() {
  const { api, context } = useSession();
  const inCompany = context?.mode === 'TENANT';
  const home = useQuery({ queryKey: ['catalog', 'home'], queryFn: () => api.catalog.home() });
  const q = useQuery({ queryKey: ['catalog', 'planets'], queryFn: () => api.catalog.planets() });
  const [f, setF] = useState<Filter>('todos');
  const [text, setText] = useState('');
  const all = useMemo(() => q.data?.items ?? [], [q.data]);
  const filters = FILTERS.filter(([k]) => (!inCompany || !['vida', 'trabalho', 'free', 'prem'].includes(k)) && (k !== 'escola' || all.some((p) => match(p, 'escola'))));
  const term = text.trim().toLowerCase();
  const list = all.filter((p) => match(p, f) && (!term || p.name.toLowerCase().includes(term) || (p.description ?? '').toLowerCase().includes(term)));
  const h = home.data;
  return (
    <div className="wrap">
      <Hud streak={h?.progress.streakDays ?? 0} xp={h?.progress.totalXp ?? 0} premium={h?.premium} />
      <div>
        <h1 style={{ fontSize: 28 }}>{inCompany ? 'Planetas da empresa' : 'Escolha seu planeta'}</h1>
        <p className="sub" style={{ marginTop: 4 }}>{inCompany ? 'Os temas que a sua empresa liberou pra você.' : 'Cada planeta é um tema. Entre nele pra ver os cursos.'}</p>
      </div>
      <div className="search">
        <Icon name="search" />
        <input className="inp" placeholder="Buscar tema ou curso" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" aria-label="Buscar tema ou curso" />
      </div>
      <div className="chips">{filters.map(([k, l]) => <Chip key={k} label={l} n={all.filter((p) => match(p, k)).length} on={f === k} onClick={() => setF(k)} />)}</div>
      {q.isLoading ? <Loading /> : q.error ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> : !list.length ? (
        <div className="card empty">{f === 'andamento' && !term ? 'Você ainda não começou nenhum curso. Escolha um planeta em "Todos".' : `Nada encontrado${term ? ` para "${text.trim()}"` : ''}. Tente outro nome ou filtro.`}</div>
      ) : (
        <div className="list">
          <span className="count">{list.length} {list.length > 1 ? 'planetas' : 'planeta'}</span>
          {list.map((p) => <ThemeRow key={p.id} p={p} />)}
        </div>
      )}
    </div>
  );
}

/** .theme-row: planeta com o astronauta, nome, cursos, selos e progresso. */
function ThemeRow({ p }: { p: PlanetCard }) {
  const c = themeCols(p)[0];
  return (
    <Link href={`/estudar/planeta/${p.slug}?de=cursos`} aria-label={`Planeta ${planetName(p.name)}`} className={p.comingSoon ? 'card theme-row soon' : 'card theme-row'}
      style={{ borderColor: `color-mix(in srgb,${c} 40%,transparent)`, background: `linear-gradient(120deg,color-mix(in srgb,${c} 18%,transparent),rgba(255,255,255,.03))` }}>
      <PlanetArt visual={p.visual} themeColor={p.themeColor} size={88} soon={p.comingSoon} />
      <span>
        <b>{p.name}</b>
        <small>{planetMeta(p)}</small>
        <span className="tags">
          {p.badges.includes('GRATIS') && <Tag kind="free">Grátis</Tag>}
          {p.badges.includes('PREMIUM') && <Tag kind="prem">Premium</Tag>}
          {p.badges.includes('CERTIFICADO') && <Tag kind="cert">Certificado</Tag>}
          {p.comingSoon && <Tag>Em breve</Tag>}
        </span>
        {p.progressPct > 0 && <span className="tbar"><i style={{ width: `${Math.round(p.progressPct)}%` }} /></span>}
      </span>
      <Icon name="r" size={18} style={{ color: 'var(--dim)' }} />
    </Link>
  );
}
