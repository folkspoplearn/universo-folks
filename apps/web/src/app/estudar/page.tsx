'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SERIES, fmt, planetName, planetSerie, protoShade, serieName, type CatalogHome, type PlanetCard } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading } from '@/components/ui';
import { Astro, Bar, Guide, Hud, Icon, PlanetArt, PlanetThumb, SecHead, Tag, cx, themeCols, vars } from '@/components/proto/ui';
import { welcomeSeen } from '@/lib/welcome';

type Gal = 'para-a-vida' | 'para-o-trabalho' | 'para-a-escola';
const GALS: { value: Gal; label: string }[] = [
  { value: 'para-a-vida', label: 'Para a vida' },
  { value: 'para-o-trabalho', label: 'Para o trabalho' },
  { value: 'para-a-escola', label: 'Para a escola' },
];
/** série escolhida na aba Para a escola (fica enquanto a página está aberta, como o HOME.serie do protótipo) */
let savedSerie = '';

/** Início (home() do protótipo). */
export default function Inicio() {
  const { api, context, user } = useSession();
  const router = useRouter();
  const home = useQuery({ queryKey: ['catalog', 'home'], queryFn: () => api.catalog.home() });
  const planets = useQuery({ queryKey: ['catalog', 'planets'], queryFn: () => api.catalog.planets() });
  const [gal, setGal] = useState<Gal>('para-a-vida');
  const [serie, setSerieState] = useState(savedSerie);
  const setSerie = (v: string) => { savedSerie = v; setSerieState(v); };

  // boas-vindas (uma vez por pessoa neste aparelho): só para quem ainda não estudou nada
  const fresh = !!home.data && home.data.progress.totalXp === 0 && home.data.continueStudying.length === 0 && home.data.assignments.length === 0;
  useEffect(() => {
    if (fresh && user && !welcomeSeen(user.id)) router.push('/estudar/boas-vindas');
  }, [fresh, user, router]);

  if (home.isLoading) return <div className="wrap"><Loading /></div>;
  if (home.error) return <div className="wrap"><ErrorBox error={home.error} onRetry={() => home.refetch()} /></div>;
  const h = home.data!;
  const all = planets.data?.items ?? [];
  const inCompany = context?.mode === 'TENANT';
  const cats = new Set(all.map((p) => p.category.slug));
  const gals = GALS.filter((g) => cats.has(g.value) || g.value !== 'para-a-escola');
  // quem estuda pela empresa vê os planetas que a empresa liberou, sem as abas de galáxia (homeCo() do protótipo)
  const list = inCompany ? all : all.filter((p) => p.category.slug === gal && (gal !== 'para-a-escola' || planetSerie(p.name) === serie));
  const name = h.greetingName;

  return (
    <div className="wrap">
      <Hud streak={h.progress.streakDays} xp={h.progress.totalXp} premium={h.premium} />
      <Guide mood="idle">E aí{name ? <>, <b>{name}</b></> : null}, beleza? Bora continuar?</Guide>
      <Goal h={h} />

      {h.assignments.length > 0 && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <SecHead title="Trilhas da empresa" />
          {h.assignments.map((a) => (
            <Link key={a.id} className="card" href={a.courseId ? `/estudar/curso/${a.courseId}` : a.planetSlug ? `/estudar/planeta/${a.planetSlug}` : '/estudar/planetas'} style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 10, padding: 14 }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <b style={{ fontSize: 16, fontWeight: 800 }}>{a.title}</b>
                {a.mandatory && <Tag>Obrigatória</Tag>}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Bar value={a.progressPct} style={{ flex: 1 }} /><span style={{ fontSize: 12, fontWeight: 800, color: 'var(--amber)' }}>{Math.round(a.progressPct)}%</span></span>
              <small style={{ color: a.overdue ? 'var(--red)' : 'var(--muted)', fontSize: 13 }}>
                {a.completed ? 'Concluída' : a.overdue ? 'Atrasada' : a.dueDate ? `Prazo ${fmt.dateOnly(a.dueDate)}` : 'Sem prazo'}
              </small>
            </Link>
          ))}
        </section>
      )}

      <Continue h={h} planets={all} />

      <section className="explorer" style={vars({ '--th': themeCols(list[0])[0] })}>
        <SecHead title={inCompany ? 'Planetas da empresa' : 'Explore os planetas'} action="Ver lista" href="/estudar/planetas" />
        {!inCompany && gals.length > 1 && (
          <div className={cx('seg', gals.length === 3 && 'seg3')}>
            {gals.map((g) => <button key={g.value} className={cx(gal === g.value && 'on')} onClick={() => setGal(g.value)}>{g.label}</button>)}
          </div>
        )}
        {planets.isLoading ? <Loading /> : planets.error ? <ErrorBox error={planets.error} /> : !inCompany && gal === 'para-a-escola' && !serie ? (
          <>
            <p className="serh">Escolha a série</p>
            <SerieList planets={all.filter((p) => p.category.slug === 'para-a-escola')} onPick={setSerie} />
          </>
        ) : (
          <>
            {!inCompany && gal === 'para-a-escola' && <div className="serbar"><b>{serieName(serie)}</b><button onClick={() => setSerie('')}>Trocar série</button></div>}
            {list.length
              ? <Explorer key={`${inCompany}${gal}${serie}`} list={list} eyebrow={inCompany ? 'Liberado pela sua empresa' : gal === 'para-a-vida' ? 'Para a vida' : gal === 'para-a-escola' ? `Para a escola · ${serieName(serie)}` : 'Biblioteca · para o trabalho'} />
              : <p className="sub">Nenhum planeta aqui ainda.</p>}
          </>
        )}
      </section>
    </div>
  );
}

/** .card.goal: jornada e meta do dia. */
function Goal({ h }: { h: CatalogHome }) {
  const p = h.progress;
  const done = p.todayXp >= p.dailyGoalXp;
  return (
    <div className="card goal">
      <span className="gi"><Icon name="fire" /></span>
      <span className="gt">
        <b>Jornada de {p.streakDays} {p.streakDays === 1 ? 'dia' : 'dias'}</b>
        <small>Meta do dia: {Math.min(p.todayXp, p.dailyGoalXp)}/{p.dailyGoalXp} XP</small>
        <Bar value={p.dailyGoalXp ? (p.todayXp / p.dailyGoalXp) * 100 : 0} />
      </span>
      {done && <span className="tag t-free">Meta batida</span>}
    </div>
  );
}

type Cont = CatalogHome['continueStudying'][number] & { planet?: Pick<PlanetCard, 'name' | 'slug' | 'visual' | 'themeColor'>; nextStep?: { title: string } };

/** "Continue estudando": cartões dos cursos em andamento ou o "Comece por aqui". */
function Continue({ h, planets }: { h: CatalogHome; planets: PlanetCard[] }) {
  const items = h.continueStudying as Cont[];
  const start = planets.find((p) => !p.comingSoon && !p.locked && p.badges.includes('GRATIS') && p.category.slug === 'para-a-vida') ?? planets.find((p) => !p.comingSoon && !p.locked);
  if (!items.length && !start) return null;
  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <SecHead title="Continue estudando" count={items.length > 1 ? `${items.length} em andamento` : undefined} />
      {items.length ? <div className="hscroll">{items.map((c) => <ContCard key={c.courseId} c={c} />)}</div> : start ? <StartCard p={start} /> : null}
    </section>
  );
}

function ContCard({ c }: { c: Cont }) {
  const col = themeCols(c.planet)[0];
  const pct = Math.round(c.progressPct ?? 0);
  return (
    <Link href={`/estudar/curso/${c.courseId}`} className="card cont" style={{ borderColor: `color-mix(in srgb,${col} 50%,transparent)`, background: `linear-gradient(130deg,color-mix(in srgb,${col} 30%,transparent),rgba(255,255,255,.04))` }}>
      <span className="row"><PlanetArt visual={c.planet?.visual} themeColor={c.planet?.themeColor} size={70} /><span><small>Planeta {c.planet?.name ?? c.planetName}</small><b>{c.title}</b></span></span>
      <span className="nx">Próxima etapa: <b>{c.nextStep?.title ?? 'Concluído'}</b></span>
      <span className="row" style={{ gap: 10 }}><Bar value={pct} style={{ flex: 1 }} /><span className="pct">{pct}%</span></span>
    </Link>
  );
}

const stepTitle = (l: { type: string; title: string }) => (l.type === 'LESSON' && !/^aula\b/i.test(l.title) ? `Aula: ${l.title}` : l.title);

/** .card.cont.hero: quem ainda não começou nada vê o primeiro curso grátis. */
function StartCard({ p }: { p: PlanetCard }) {
  const { api } = useSession();
  const detail = useQuery({ queryKey: ['catalog', 'planet', p.slug], queryFn: () => api.catalog.planet(p.slug) });
  const course = detail.data?.courses.find((c) => !c.locked) ?? detail.data?.courses[0];
  const trail = useQuery({ queryKey: ['trail', course?.id], queryFn: () => api.learning.trail(course!.id), enabled: !!course });
  const first = trail.data?.units?.[0]?.lessons?.[0];
  return (
    <Link href={course ? `/estudar/curso/${course.id}` : `/estudar/planeta/${p.slug}`} className="card cont hero" style={{ width: '100%' }}>
      <span className="row"><PlanetArt visual={p.visual} themeColor={p.themeColor} size={70} /><span><small>Comece por aqui · grátis</small><b>{course?.title ?? p.name}</b></span></span>
      {first && <span className="nx">Primeira etapa: <b>{stepTitle(first)}</b></span>}
    </Link>
  );
}

/** .serl: escolha da série na aba Para a escola. */
function SerieList({ planets, onPick }: { planets: PlanetCard[]; onPick: (s: string) => void }) {
  return (
    <div className="serl">
      {SERIES.map(([group, items]) => (
        <div key={group} style={{ display: 'contents' }}>
          <h3>{group}</h3>
          {items.map(([id, label, age]) => {
            const n = planets.filter((p) => planetSerie(p.name) === id).length;
            return (
              <button key={id} className={cx('card serb', !n && 'off')} disabled={!n} onClick={() => onPick(id)}>
                <b>{label}</b>
                <span><small>{age}</small><em>{n ? `${n} ${n > 1 ? 'matérias' : 'matéria'}` : 'Em breve'}</em></span>
                {!!n && <Icon name="r" />}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** .pstage + .pdots + .card.pinfo: um planeta por vez, com setas, pontinhos e o cartão de entrar. */
function Explorer({ list, eyebrow }: { list: PlanetCard[]; eyebrow: string }) {
  const [i, setI] = useState(0);
  const router = useRouter();
  const x0 = useRef<number | null>(null);
  const idx = ((i % list.length) + list.length) % list.length;
  const t = list[idx];
  const th = themeCols(t)[0];
  const meta = useMemo(() => `${t.courseCount} ${t.courseCount === 1 ? 'curso' : 'cursos'} · ${t.comingSoon ? 'em breve' : t.badges.includes('GRATIS') ? 'grátis' : 'premium'}`, [t]);
  const name = planetName(t.name);
  const href = `/estudar/planeta/${t.slug}`;
  return (
    <>
      <div className="pstage" role="button" tabIndex={0} aria-label={`Entrar no planeta ${name}`} style={vars({ '--th': th })}
        onClick={() => router.push(href)} onKeyDown={(e) => { if (e.key === 'Enter') router.push(href); else if (e.key === 'ArrowLeft') setI(idx - 1); else if (e.key === 'ArrowRight') setI(idx + 1); }}
        onTouchStart={(e) => { x0.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { if (x0.current == null) return; const dx = e.changedTouches[0].clientX - x0.current; x0.current = null; if (Math.abs(dx) > 50) setI(idx + (dx < 0 ? 1 : -1)); }}>
        <div className="pslot"><PlanetThumb cls="pl" visual={t.visual} themeColor={t.themeColor} soon={t.comingSoon} /></div>
        <div className="pastro"><Astro look={t.visual?.look} /></div>
        <span className="ptag">Planeta {name}</span>
        {list.length > 1 && (
          <>
            <button className="arrow l" aria-label="Planeta anterior" onClick={(e) => { e.stopPropagation(); setI(idx - 1); }}><Icon name="l" /></button>
            <button className="arrow r" aria-label="Próximo planeta" onClick={(e) => { e.stopPropagation(); setI(idx + 1); }}><Icon name="r" /></button>
          </>
        )}
      </div>
      {list.length > 1 && <div className="pdots" style={vars({ '--th': th })}>{list.map((x, k) => <button key={x.id} className={cx(k === idx && 'on')} onClick={() => setI(k)} aria-label={planetName(x.name)} />)}</div>}
      <div className="card pinfo" style={vars({ '--th': th })}>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{name}</h2>
        <span className="meta">{meta}</span>
        <Link href={href} className="btn sm" style={vars({ '--c': th, '--cd': protoShade(th, -0.4), '--tc': '#fff' })}>{t.comingSoon ? 'Espiar' : 'Entrar'}</Link>
      </div>
    </>
  );
}
