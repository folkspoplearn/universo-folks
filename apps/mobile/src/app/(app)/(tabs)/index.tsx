import { useQuery } from '@tanstack/react-query';
import { Link, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { flagStore, welcomeKey } from '@/lib/secure';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { fmt, protoShade, type CatalogHome, type PlanetCard } from '@folks/shared';
import { useSession } from '@/lib/session';
import { ErrorBox, Loading, Screen, Text } from '@/components/ui';
import { InstallApp } from '@/components/install-app';
import { Guide } from '@/components/space/guide';
import { Astronaut } from '@/components/space/astronaut';
import { Bar, Btn, Eyebrow, Gradient, GlassCard, Hud, Icon, P, PlanetArt, PlanetThumb, SecHead, Seg, Tag, alpha, mixHex, themeCols } from '@/components/proto';
import { SERIES, planetName, planetSerie, serieName } from '@folks/shared';

type Gal = 'para-a-vida' | 'para-o-trabalho' | 'para-a-escola';
const GALS: { value: Gal; label: string; flex: number }[] = [
  { value: 'para-a-vida', label: 'Para a vida', flex: 1 },
  { value: 'para-o-trabalho', label: 'Para o trabalho', flex: 1.25 },
  { value: 'para-a-escola', label: 'Para a escola', flex: 1.1 },
];
/** série escolhida na aba Para a escola (fica enquanto o app está aberto, como o HOME.serie do protótipo) */
let savedSerie = '';

/** Início (home() do protótipo). */
export default function Inicio() {
  const { api, context } = useSession();
  const router = useRouter();
  const home = useQuery({ queryKey: ['catalog', 'home'], queryFn: () => api.catalog.home() });
  const planets = useQuery({ queryKey: ['catalog', 'planets'], queryFn: () => api.catalog.planets() });
  const [gal, setGal] = useState<Gal>('para-a-vida');
  const [serie, setSerieState] = useState(savedSerie);
  const setSerie = (v: string) => { savedSerie = v; setSerieState(v); };

  // boas-vindas (uma vez por pessoa neste aparelho): só para quem ainda não estudou nada
  const { user } = useSession();
  const fresh = !!home.data && home.data.progress.totalXp === 0 && home.data.continueStudying.length === 0 && home.data.assignments.length === 0;
  useEffect(() => {
    if (!fresh || !user) return;
    let alive = true;
    void flagStore.get(welcomeKey(user.id)).then((v) => { if (alive && !v) router.push('/boas-vindas'); });
    return () => { alive = false; };
  }, [fresh, user, router]);

  if (home.isLoading) return <Screen><Loading /></Screen>;
  if (home.error) return <Screen><ErrorBox error={home.error} onRetry={() => home.refetch()} /></Screen>;
  const h = home.data!;
  const all = planets.data?.items ?? [];
  const inCompany = context?.mode === 'TENANT';
  const cats = new Set(all.map((p) => p.category.slug));
  const gals = GALS.filter((g) => cats.has(g.value) || g.value !== 'para-a-escola');
  // na empresa, os planetas liberados pela empresa, sem as abas (homeCo do protótipo)
  const list = inCompany ? all : all.filter((p) => p.category.slug === gal && (gal !== 'para-a-escola' || planetSerie(p.name) === serie));
  const name = h.greetingName;

  return (
    <Screen wrap>
      <Hud streak={h.progress.streakDays} xp={h.progress.totalXp} premium={h.premium} />
      <InstallApp compact />
      <Guide text={`E aí${name ? ', ' + name : ''}, beleza? Bora continuar?`}>
        E aí{name ? <>, <Text weight="black" size={15} style={{ color: '#6a3df0' }}>{name}</Text></> : null}, beleza? Bora continuar?
      </Guide>
      <Goal h={h} />

      {h.assignments.length > 0 && (
        <View style={{ gap: 12 }}>
          <SecHead title="Trilhas da empresa" />
          {h.assignments.map((a) => (
            <Link key={a.id} href={a.courseId ? { pathname: '/curso/[id]', params: { id: a.courseId } } : a.planetSlug ? { pathname: '/planeta/[slug]', params: { slug: a.planetSlug } } : '/planetas'} asChild>
              <Pressable accessibilityRole="button">
                <GlassCard style={{ padding: 14, gap: 10 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <Text weight="black" size={16} style={{ flex: 1 }}>{a.title}</Text>
                    {a.mandatory && <Tag>Obrigatória</Tag>}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View style={{ flex: 1 }}><Bar value={a.progressPct} /></View>
                    <Text weight="black" size={12} style={{ color: P.amber }}>{Math.round(a.progressPct)}%</Text>
                  </View>
                  <Text size={13} style={{ color: a.overdue ? P.red : P.muted }}>
                    {a.completed ? 'Concluída' : a.overdue ? 'Atrasada' : a.dueDate ? `Prazo ${fmt.dateOnly(a.dueDate)}` : 'Sem prazo'}
                  </Text>
                </GlassCard>
              </Pressable>
            </Link>
          ))}
        </View>
      )}

      <Continue h={h} planets={all} />

      <View style={{ gap: 12 }}>
        <SecHead title="Explore os planetas" action="Ver lista" onAction={() => router.push('/planetas')} />
        {!inCompany && gals.length > 1 && <Seg small={gals.length === 3} options={gals} value={gal} onChange={(v) => setGal(v)} />}
        {planets.isLoading ? <Loading /> : planets.error ? <ErrorBox error={planets.error} /> : !inCompany && gal === 'para-a-escola' && !serie ? (
          <SerieList planets={all.filter((p) => p.category.slug === 'para-a-escola')} onPick={setSerie} />
        ) : (
          <>
            {!inCompany && gal === 'para-a-escola' && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 2, paddingTop: 2 }}>
                <Text weight="black" size={16}>{serieName(serie)}</Text>
                <Pressable onPress={() => setSerie('')} accessibilityRole="button"><Text weight="bold" size={13} style={{ color: P.amber, textDecorationLine: 'underline' }}>Trocar série</Text></Pressable>
              </View>
            )}
            {list.length ? <Explorer key={gal + serie} list={list} eyebrow={inCompany ? 'Planetas da empresa' : gal === 'para-a-vida' ? 'Para a vida' : gal === 'para-a-escola' ? `Para a escola · ${serieName(serie)}` : 'Biblioteca · para o trabalho'} /> : <Text style={{ color: P.muted }}>Nenhum planeta aqui ainda.</Text>}
          </>
        )}
      </View>
    </Screen>
  );
}

/** .card.goal: jornada e meta do dia. */
function Goal({ h }: { h: CatalogHome }) {
  const p = h.progress;
  const done = p.todayXp >= p.dailyGoalXp;
  return (
    <GlassCard style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, marginTop: -8 }}>
      <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)' }}><Icon name="fire" size={26} /></View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text weight="black" size={15}>Jornada de {p.streakDays} {p.streakDays === 1 ? 'dia' : 'dias'}</Text>
        <Text size={13} style={{ color: P.muted }}>Meta do dia: {Math.min(p.todayXp, p.dailyGoalXp)}/{p.dailyGoalXp} XP</Text>
        <Bar value={p.dailyGoalXp ? (p.todayXp / p.dailyGoalXp) * 100 : 0} />
      </View>
      {done && <Tag kind="free">Meta batida</Tag>}
    </GlassCard>
  );
}

type Cont = CatalogHome['continueStudying'][number] & { planet?: Pick<PlanetCard, 'name' | 'slug' | 'visual' | 'themeColor'>; nextStep?: { title: string } };

/** "Continue estudando": cartões dos cursos em andamento ou o "Comece por aqui". */
function Continue({ h, planets }: { h: CatalogHome; planets: PlanetCard[] }) {
  const { width } = useWindowDimensions();
  const items = h.continueStudying as Cont[];
  const start = planets.find((p) => !p.comingSoon && !p.locked && p.badges.includes('GRATIS') && p.category.slug === 'para-a-vida') ?? planets.find((p) => !p.comingSoon && !p.locked);
  if (!items.length && !start) return null;
  return (
    <View style={{ gap: 12 }}>
      <SecHead title="Continue estudando" right={items.length > 1 ? <Text weight="bold" size={13} style={{ color: P.dim }}>{items.length} em andamento</Text> : undefined} />
      {items.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={Math.min(300, width * 0.82) + 12} decelerationRate="fast" style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 16, paddingTop: 2, paddingBottom: 6 }}>
          {items.map((c) => <ContCard key={c.courseId} c={c} width={items.length === 1 ? width - 32 : Math.min(300, width * 0.82)} />)}
        </ScrollView>
      ) : start ? <StartCard p={start} /> : null}
    </View>
  );
}

function ContCard({ c, width }: { c: Cont; width: number }) {
  const col = themeCols(c.planet)[0];
  const pct = Math.round(c.progressPct ?? 0);
  return (
    <Link href={{ pathname: '/curso/[id]', params: { id: c.courseId } }} asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={`${c.title}, ${pct}%`} style={{ width, borderRadius: 22, borderWidth: 1, borderColor: alpha(col, 0.5), overflow: 'hidden', padding: 14, gap: 10 }}>
        <Gradient angle={130} stops={[[alpha(col, 0.3), 0], ['#ffffff0a', 1]]} />
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-end' }}>
          <PlanetArt visual={c.planet?.visual} themeColor={c.planet?.themeColor} size={70} />
          <View style={{ flex: 1 }}>
            <Text size={13} style={{ color: P.muted }}>Planeta {c.planet?.name ?? c.planetName}</Text>
            <Text weight="black" size={16} style={{ lineHeight: 20 }}>{c.title}</Text>
          </View>
        </View>
        <Text size={13} style={{ color: P.muted }}>Próxima etapa: <Text weight="black" size={13}>{c.nextStep?.title ?? 'Concluído'}</Text></Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}><Bar value={pct} /></View>
          <Text weight="black" size={12} style={{ color: P.amber }}>{pct}%</Text>
        </View>
      </Pressable>
    </Link>
  );
}

/** .card.cont.hero: quem ainda não começou nada vê o primeiro curso grátis. */
function StartCard({ p }: { p: PlanetCard }) {
  const { api } = useSession();
  const router = useRouter();
  const detail = useQuery({ queryKey: ['catalog', 'planet', p.slug], queryFn: () => api.catalog.planet(p.slug) });
  const course = detail.data?.courses.find((c) => !c.locked) ?? detail.data?.courses[0];
  const trail = useQuery({ queryKey: ['trail', course?.id], queryFn: () => api.learning.trail(course!.id), enabled: !!course });
  const first = trail.data?.units?.[0]?.lessons?.[0];
  const go = () => course ? router.push({ pathname: '/curso/[id]', params: { id: course.id } }) : router.push({ pathname: '/planeta/[slug]', params: { slug: p.slug } });
  return (
    <Pressable onPress={go} accessibilityRole="button" style={{ borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', overflow: 'hidden', padding: 14, gap: 10 }}>
      <Gradient angle={135} stops={[['#9b7bff59', 0], ['#ff5fa238', 1]]} />
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-end' }}>
        <PlanetArt visual={p.visual} themeColor={p.themeColor} size={70} />
        <View style={{ flex: 1 }}>
          <Text size={13} style={{ color: P.muted }}>Comece por aqui · grátis</Text>
          <Text weight="black" size={16} style={{ lineHeight: 20 }}>{course?.title ?? p.name}</Text>
        </View>
      </View>
      {first && <Text size={13} style={{ color: P.muted }}>Primeira etapa: <Text weight="black" size={13}>{stepTitle(first)}</Text></Text>}
    </Pressable>
  );
}
const stepTitle = (l: { type: string; title: string }) => (l.type === 'LESSON' && !/^aula\b/i.test(l.title) ? `Aula: ${l.title}` : l.title);

/** .serl: escolha da série na aba Para a escola. */
function SerieList({ planets, onPick }: { planets: PlanetCard[]; onPick: (s: string) => void }) {
  return (
    <View style={{ gap: 8 }}>
      <Text weight="black" size={15} style={{ marginTop: 4 }}>Escolha a série</Text>
      {SERIES.map(([group, items]) => (
        <View key={group} style={{ gap: 8 }}>
          <Text weight="black" size={12} style={{ color: '#ab9dbf', letterSpacing: 1, textTransform: 'uppercase', marginTop: 10 }}>{group}</Text>
          {items.map(([id, label, age]) => {
            const n = planets.filter((p) => planetSerie(p.name) === id).length;
            return (
              <Pressable key={id} disabled={!n} onPress={() => onPick(id)} accessibilityRole="button" accessibilityState={{ disabled: !n }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: P.line, backgroundColor: P.glass, opacity: n ? 1 : 0.45 }}>
                <Text weight="black" size={17} style={{ minWidth: 84 }}>{label}</Text>
                <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Text size={13} style={{ color: '#ab9dbf' }}>{age}</Text>
                  <Text weight="bold" size={12.5} style={{ color: n ? '#7be3a6' : '#ab9dbf' }}>{n ? `${n} ${n > 1 ? 'matérias' : 'matéria'}` : 'Em breve'}</Text>
                </View>
                {!!n && <Icon name="r" size={18} style={{ opacity: 0.7 }} />}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** .pstage + .pdots + .pinfo: um planeta por vez, com setas, pontinhos e o cartão de entrar. */
function Explorer({ list, eyebrow }: { list: PlanetCard[]; eyebrow: string }) {
  const [i, setI] = useState(0);
  const idx = ((i % list.length) + list.length) % list.length;
  const t = list[idx];
  const cols = themeCols(t);
  const th = cols[0];
  const router = useRouter();
  const x0 = useRef(0);
  const enter = () => router.push({ pathname: '/planeta/[slug]', params: { slug: t.slug } });
  const meta = useMemo(() => `${t.courseCount} ${t.courseCount === 1 ? 'curso' : 'cursos'} · ${planetSerie(t.name) ? serieName(planetSerie(t.name)) : t.comingSoon ? 'em breve' : t.badges.includes('GRATIS') ? 'grátis' : 'premium'}`, [t]);
  const name = planetName(t.name);
  return (
    <View style={{ gap: 12 }}>
      <View style={{ height: 380 }}
        onTouchStart={(e) => { x0.current = e.nativeEvent.pageX; }}
        onTouchEnd={(e) => { const dx = e.nativeEvent.pageX - x0.current; if (Math.abs(dx) > 50) setI(idx + (dx < 0 ? 1 : -1)); }}>
        <Pressable onPress={enter} accessibilityRole="button" accessibilityLabel={`Entrar no planeta ${name}`} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 150, alignItems: 'center' }}><PlanetThumb visual={t.visual} themeColor={t.themeColor} soon={t.comingSoon} size={190} /></View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 8, alignItems: 'center' }}><Astronaut look={t.visual?.look} width={120} /></View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 4, alignItems: 'center' }}>
          <View style={{ paddingVertical: 5, paddingHorizontal: 12, borderRadius: 999, backgroundColor: 'rgba(10,12,40,0.6)', borderWidth: 1, borderColor: P.line2 }}>
            <Text weight="black" size={12} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Planeta {name}</Text>
          </View>
        </View>
        </Pressable>
        {list.length > 1 && (['l', 'r'] as const).map((d) => (
          <Pressable key={d} onPress={() => setI(idx + (d === 'l' ? -1 : 1))} accessibilityRole="button" accessibilityLabel={d === 'l' ? 'Planeta anterior' : 'Próximo planeta'}
            style={{ position: 'absolute', top: 380 * 0.7 - 22, [d === 'l' ? 'left' : 'right']: 0, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10,12,40,0.6)', borderWidth: 1, borderColor: P.line2 }}>
            <Icon name={d} size={20} />
          </Pressable>
        ))}
      </View>
      {list.length > 1 && (
        <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
          {list.map((x, k) => (
            <Pressable key={x.id} onPress={() => setI(k)} accessibilityRole="button" accessibilityLabel={planetName(x.name)} hitSlop={6}
              style={{ width: k === idx ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: k === idx ? th : 'rgba(255,255,255,0.25)' }} />
          ))}
        </View>
      )}
      <View style={{ borderRadius: 22, borderWidth: 1, borderColor: alpha(th, 0.45), overflow: 'hidden', paddingVertical: 16, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Gradient angle={120} stops={[[alpha(th, 0.26), 0], ['#ffffff0a', 1]]} />
        <View style={{ flex: 1, gap: 4 }}>
          <Eyebrow color={mixHex(th, '#ffffff', 0.5)}>{eyebrow}</Eyebrow>
          <Text weight="black" size={24} style={{ letterSpacing: -0.2 }}>{name}</Text>
          <Text weight="semibold" size={13} style={{ color: P.muted }}>{meta}</Text>
        </View>
        <Btn sm title={t.comingSoon ? 'Espiar' : 'Entrar'} onPress={enter} colors={[th, protoShade(th, -0.4), '#fff']} />
      </View>
    </View>
  );
}
